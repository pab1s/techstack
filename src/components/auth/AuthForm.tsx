"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/format";

type Mode = "login" | "signup";
type Pending = "form" | "demo" | null;

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const isSignup = mode === "signup";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);

    if (isSignup && name.trim().length < 2) {
      setError("Please enter a name between 2 and 60 characters.");
      return;
    }
    if (!email.trim() || !password) {
      setError(isSignup ? "Fill in your email and a password to create an account." : "Enter your email and password to sign in.");
      return;
    }
    if (isSignup && (password.length < 8 || password.length > 128)) {
      setError("Password must be between 8 and 128 characters.");
      return;
    }

    setPending("form");
    try {
      const payload = isSignup
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      let data: { error?: unknown } | null = null;
      try {
        data = (await response.json()) as { error?: unknown };
      } catch {
        data = null;
      }

      if (!response.ok) {
        const message =
          data && typeof data.error === "string"
            ? data.error
            : "Something went wrong. Please try again.";
        setError(message);
        setPending(null);
        return;
      }

      // Full navigation (not a client transition) so the server layout
      // re-reads the session cookie and renders the signed-in shell.
      router.push("/");
      router.refresh();
    } catch {
      setError("We couldn’t reach the server. Check your connection and try again.");
      setPending(null);
    }
  }

  async function handleDemo() {
    if (pending) return;
    setError(null);
    setPending("demo");
    try {
      const response = await fetch("/api/auth/demo", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
      });

      let data: { error?: unknown } | null = null;
      try {
        data = (await response.json()) as { error?: unknown };
      } catch {
        data = null;
      }

      if (!response.ok) {
        const message =
          data && typeof data.error === "string"
            ? data.error
            : "Something went wrong. Please try again.";
        setError(message);
        setPending(null);
        return;
      }

      // Full navigation (not a client transition) so the server layout
      // re-reads the session cookie and renders the signed-in shell.
      router.push("/");
      router.refresh();
    } catch {
      setError("We couldn’t reach the server. Check your connection and try again.");
      setPending(null);
    }
  }

  const inputClasses =
    "h-11 w-full rounded-xl border border-line bg-white/70 px-3.5 text-[14px] text-ink placeholder:text-faint transition-colors focus:border-ember focus:ring-2 focus:ring-ember/15 outline-none disabled:opacity-60";

  return (
    <section
      aria-label={isSignup ? "Create an account" : "Sign in"}
      className="rounded-3xl border border-line bg-card p-6 shadow-[0_28px_70px_-46px_rgba(27,26,23,0.45)] sm:p-8"
    >
      <div className="mb-6">
        <p className="eyebrow text-ember">{isSignup ? "Create your account" : "Welcome back"}</p>
        <h1 className="mt-2.5 font-serif text-[30px] font-medium leading-[1.08] tracking-[-0.03em] text-ink sm:text-[34px]">
          {isSignup ? "Join the reading room." : "Sign in to TechStack."}
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">
          {isSignup
            ? "Follow the publications you trust and keep the posts worth revisiting."
            : "Pick up your follows, saved posts, and your ranked feed."}
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-ember/25 bg-ember-soft/70 px-3.5 py-2.5 text-[13px] leading-snug text-ember-dark animate-fade-in"
        >
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {isSignup ? (
          <div>
            <label htmlFor="auth-name" className="mb-1.5 block text-[12.5px] font-semibold tracking-[-0.005em] text-ink">
              Name
            </label>
            <input
              id="auth-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ada Lovelace"
              disabled={pending !== null}
              className={inputClasses}
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="auth-email" className="mb-1.5 block text-[12.5px] font-semibold tracking-[-0.005em] text-ink">
            Email
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            disabled={pending !== null}
            className={inputClasses}
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="mb-1.5 block text-[12.5px] font-semibold tracking-[-0.005em] text-ink">
            Password
          </label>
          <div className="relative">
            <input
              id="auth-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              minLength={isSignup ? 8 : undefined}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={isSignup ? "At least 8 characters" : "Your password"}
              disabled={pending !== null}
              className={cn(inputClasses, "pr-11")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/[0.05] hover:text-ink"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {isSignup ? (
            <p className="mt-1.5 text-[11.5px] text-muted">Use 8–128 characters.</p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={pending !== null}
          className={buttonClasses("primary", "lg", "mt-1 w-full")}
        >
          {pending === "form" ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              {isSignup ? "Creating account…" : "Signing in…"}
            </>
          ) : isSignup ? (
            "Create account"
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <div>
        <button
          type="button"
          onClick={handleDemo}
          disabled={pending !== null}
          className={buttonClasses("secondary", "lg", "w-full")}
        >
          {pending === "demo" ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              Opening demo…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-ember" aria-hidden="true" />
              Continue with the demo account
            </>
          )}
        </button>
        <p className="mt-2 text-center font-mono text-[10.5px] tracking-[0.02em] text-muted">
          demo@techstack.dev · demo1234
        </p>
      </div>

      <p className="mt-6 border-t border-line pt-5 text-center text-[13px] text-ink-soft">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="link-underline font-semibold text-ink hover:text-ember-dark">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to TechStack?{" "}
            <Link href="/signup" className="link-underline font-semibold text-ink hover:text-ember-dark">
              Create an account
            </Link>
          </>
        )}
      </p>
    </section>
  );
}
