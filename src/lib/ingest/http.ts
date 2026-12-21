import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const BROWSER_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export function browserHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    "User-Agent": BROWSER_UA,
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    // Note: no Cache-Control header, because some publisher edges (DoorDash) treat
    // `Cache-Control: no-cache` from a non-browser client as a bot signal.
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Upgrade-Insecure-Requests": "1",
    ...extra,
  };
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class Limiter {
  private active = 0;
  private queue: Array<() => void> = [];
  private nextStart = 0;

  constructor(
    private readonly concurrency: number,
    private readonly minIntervalMs = 0,
  ) {}

  private async acquire(): Promise<void> {
    if (this.active >= this.concurrency) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    this.active += 1;
    if (this.minIntervalMs > 0) {
      const now = Date.now();
      const wait = Math.max(0, this.nextStart - now);
      this.nextStart = Math.max(now, this.nextStart) + this.minIntervalMs;
      if (wait > 0) await sleep(wait);
    }
  }

  private release(): void {
    this.active -= 1;
    const next = this.queue.shift();
    if (next) next();
  }

  async run<T>(task: () => Promise<T>): Promise<T> {
    await this.acquire();
    try {
      return await task();
    } finally {
      this.release();
    }
  }
}

export async function mapLimit<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, async () => {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

export type FetchTextOptions = {
  timeoutMs?: number;
  retries?: number;
  headers?: Record<string, string>;
  accept?: string;
};

export type FetchTextResult = {
  text: string;
  finalUrl: string;
  status: number;
  contentType: string;
};

const RETRYABLE_STATUS = new Set([403, 408, 425, 429, 500, 502, 503, 504, 522, 524]);
const CURL_MARKER = "__TECHSTACK_CURL_META__";

/** Delay before a retry: honor Retry-After when present, else exponential backoff. */
function retryDelayMs(attempt: number, retryAfter?: string | null): number {
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) {
      return Math.min(Math.max(seconds * 1000, 250), 30_000);
    }
    const when = Date.parse(retryAfter);
    if (!Number.isNaN(when)) {
      return Math.min(Math.max(when - Date.now(), 250), 30_000);
    }
  }
  return Math.min(700 * 2 ** attempt, 8_000);
}

/**
 * Some publishers sit behind Cloudflare bot rules that reject Node's TLS
 * fingerprint but allow a normal curl request with the same browser headers.
 * Used only as a fallback when fetch gets a 403.
 */
async function fetchTextWithCurl(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number,
): Promise<FetchTextResult> {
  const maxSeconds = Math.max(5, Math.ceil(timeoutMs / 1000));
  // --http2 matters: some edges (DoorDash) reject HTTP/1.1 clients outright.
  const args = ["-sS", "-L", "--http2", "--compressed", "--max-time", String(maxSeconds)];
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === "user-agent") args.push("-A", value);
    else args.push("-H", `${key}: ${value}`);
  }
  args.push("-w", `\n${CURL_MARKER}%{http_code}\t%{url_effective}\t%{content_type}`, url);
  const { stdout } = await execFileAsync("curl", args, {
    maxBuffer: 40 * 1024 * 1024,
    timeout: timeoutMs + 5000,
  });
  const idx = stdout.lastIndexOf(`\n${CURL_MARKER}`);
  if (idx < 0) throw new Error(`curl returned no status metadata for ${url}`);
  const text = stdout.slice(0, idx);
  const meta = stdout.slice(idx + 1 + CURL_MARKER.length);
  const [statusPart, finalUrl, contentType] = meta.split("\t");
  const status = Number(statusPart);
  if (!Number.isFinite(status) || status < 200 || status >= 300) {
    const error = new Error(`HTTP ${status} for ${url}`) as Error & { status?: number };
    error.status = status;
    throw error;
  }
  return { text, finalUrl: finalUrl || url, status, contentType: contentType ?? "" };
}

export async function fetchText(url: string, options: FetchTextOptions = {}): Promise<FetchTextResult> {
  const { timeoutMs = 20_000, retries = 2, accept } = options;
  const headers = browserHeaders({
    ...(accept ? { Accept: accept } : {}),
    ...(options.headers ?? {}),
  });
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers,
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await response.text();
      if (!response.ok) {
        if (response.status === 403) {
          try {
            return await fetchTextWithCurl(url, headers, timeoutMs);
          } catch (curlError) {
            lastError = curlError;
            const curlStatus = (curlError as Error & { status?: number }).status;
            if (attempt < retries && (curlStatus === undefined || RETRYABLE_STATUS.has(curlStatus))) {
              await sleep(retryDelayMs(attempt));
              continue;
            }
            throw curlError;
          }
        }
        const error = new Error(`HTTP ${response.status} for ${url}`) as Error & { status?: number };
        error.status = response.status;
        if (attempt < retries && RETRYABLE_STATUS.has(response.status)) {
          lastError = error;
          await sleep(retryDelayMs(attempt, response.headers.get("retry-after")));
          continue;
        }
        throw error;
      }
      return {
        text,
        finalUrl: response.url || url,
        status: response.status,
        contentType: response.headers.get("content-type") ?? "",
      };
    } catch (error) {
      lastError = error;
      const status = (error as Error & { status?: number }).status;
      if (attempt < retries && (status === undefined || RETRYABLE_STATUS.has(status))) {
        await sleep(retryDelayMs(attempt));
        continue;
      }
      throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`Failed to fetch ${url}`);
}

export async function fetchJson<T>(url: string, options: FetchTextOptions = {}): Promise<T> {
  const result = await fetchText(url, {
    ...options,
    accept: options.accept ?? "application/json",
    headers: { Accept: "application/json", ...(options.headers ?? {}) },
  });
  return JSON.parse(result.text) as T;
}
