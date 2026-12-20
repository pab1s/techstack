"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, LoaderCircle, Send } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

type Status = "idle" | "loading" | "success";

function validate(name: string, url: string): string | null {
  if (name.trim().length < 2) return "Please enter the publication's name.";
  if (url.trim().length === 0) return "Please enter the publication's URL.";
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "The URL should start with http:// or https://.";
    }
  } catch {
    return "That URL doesn't look right. Include https:// at the start.";
  }
  return null;
}

export function SuggestionForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState("");
  const [formKey, setFormKey] = useState(0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading") return;
    setError(null);

    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const url = String(data.get("url") ?? "").trim();
    const note = String(data.get("note") ?? "").trim();
    const website = String(data.get("website") ?? "").trim();

    const validationError = validate(name, url);
    if (validationError) {
      setError(validationError);
      return;
    }

    setStatus("loading");
    try {
      const response = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ name, url, note, website }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (!response.ok || !payload?.ok) {
        setError(payload?.error ?? "Something went wrong. Please try again.");
        setStatus("idle");
        return;
      }
      setSubmittedName(name);
      setStatus("success");
    } catch {
      setError("Network error — please check your connection and try again.");
      setStatus("idle");
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="rounded-[24px] border border-pine/25 bg-pine-soft/60 p-6 sm:p-7"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pine text-white">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="font-serif text-[24px] font-medium leading-tight tracking-[-0.025em] text-ink">
              Thanks — suggestion received.
            </h3>
            <p className="mt-2 text-[13.5px] leading-[1.7] text-ink-soft">
              We saved <span className="font-semibold text-ink">{submittedName}</span> for review.
              Sources are added deliberately, one publisher at a time, so it may take a little
              while before it shows up in the directory.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatus("idle");
                setSubmittedName("");
                setFormKey((value) => value + 1);
              }}
              className={buttonClasses("secondary", "md", "mt-5")}
            >
              Suggest another publication
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      key={formKey}
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[24px] border border-line bg-card p-5 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset] sm:p-7"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="suggestion-name"
            className="block text-[12.5px] font-semibold text-ink"
          >
            Publication name
          </label>
          <input
            id="suggestion-name"
            name="name"
            type="text"
            required
            maxLength={120}
            autoComplete="off"
            placeholder="e.g. Discord Engineering"
            className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-paper/50 px-3.5 text-[14px] text-ink outline-none transition-colors placeholder:text-faint focus:border-ink/40 focus:bg-white"
          />
        </div>
        <div>
          <label
            htmlFor="suggestion-url"
            className="block text-[12.5px] font-semibold text-ink"
          >
            Blog or feed URL
          </label>
          <input
            id="suggestion-url"
            name="url"
            type="url"
            required
            maxLength={400}
            autoComplete="off"
            placeholder="https://example.com/engineering"
            className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-paper/50 px-3.5 text-[14px] text-ink outline-none transition-colors placeholder:text-faint focus:border-ink/40 focus:bg-white"
          />
        </div>
      </div>

      <div className="mt-4">
        <label
          htmlFor="suggestion-note"
          className="block text-[12.5px] font-semibold text-ink"
        >
          Why it belongs <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="suggestion-note"
          name="note"
          rows={3}
          maxLength={600}
          placeholder="Publisher-owned engineering blog, research lab, or team writing worth indexing…"
          className="mt-1.5 w-full resize-y rounded-xl border border-line-strong bg-paper/50 px-3.5 py-2.5 text-[14px] leading-relaxed text-ink outline-none transition-colors placeholder:text-faint focus:border-ink/40 focus:bg-white"
        />
      </div>

      {/* Honeypot field for bots — hidden from people and assistive tech. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="suggestion-website">Website</label>
        <input id="suggestion-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-ember/30 bg-ember-soft px-3.5 py-2.5 text-[12.5px] font-medium text-ember-dark"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" disabled={status === "loading"} className={buttonClasses("primary", "lg")}>
          {status === "loading" ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          {status === "loading" ? "Sending…" : "Suggest a publication"}
        </button>
        <p className="text-[11.5px] leading-relaxed text-faint">
          We only consider primary, publisher-owned sources.
        </p>
      </div>
    </form>
  );
}
