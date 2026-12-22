"use client";

import React, { useRef, useState } from "react";
import { ArrowRight, AtSign, Info, Loader2, MailCheck, RotateCcwKey, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { requestPasswordReset } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { requestLogin } from "@/lib/loginPrompt";

type Status = "idle" | "loading" | "sent";
/** Visual states the QA panel can force */
type PreviewState = "default" | "focused" | "empty" | "invalid" | "loading" | "sent";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s-]{10,15}$/;

const PREVIEWS: { id: PreviewState; label: string }[] = [
  { id: "default", label: "Default (Ready)" },
  { id: "focused", label: "Focused Input" },
  { id: "empty", label: "Empty Required Error" },
  { id: "invalid", label: "Invalid Format Error" },
  { id: "loading", label: "Request In Progress" },
  { id: "sent", label: "Instructions Sent / Success" },
];

/** The reset endpoint takes an email only, so a phone number gets its own message. */
function validate(value: string): string | null {
  const v = value.trim();
  if (!v) return "Please enter your registered email address.";
  if (EMAIL.test(v)) return null;
  if (PHONE.test(v)) return "Reset by phone number isn't available yet. Please use your registered email address.";
  return "Enter a valid email address, e.g. name@example.com.";
}

export function ForgotPasswordForm({ showPreview = false }: { showPreview?: boolean }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [sentTo, setSentTo] = useState("");
  const [preview, setPreview] = useState<PreviewState>("default");
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate(value);
    setError(problem);
    if (problem) {
      inputRef.current?.focus();
      return;
    }
    setStatus("loading");
    try {
      await requestPasswordReset(value.trim());
      setSentTo(value.trim());
      setStatus("sent");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setStatus("idle");
    }
  };

  const showState = (id: PreviewState) => {
    setPreview(id);
    setStatus(id === "loading" ? "loading" : id === "sent" ? "sent" : "idle");
    setSentTo(id === "sent" ? "yash.patel@example.com" : "");
    setValue(id === "invalid" ? "yash.patel@" : id === "loading" ? "yash.patel@example.com" : "");
    setError(id === "empty" ? validate("") : id === "invalid" ? validate("yash.patel@") : null);
    if (id === "focused") window.setTimeout(() => inputRef.current?.focus(), 0);
  };

  const loading = status === "loading";

  return (
    <div className="w-full px-4 pt-6 pb-12 sm:pt-[50px] sm:pb-[50px]">
      <div className="mx-auto w-full max-w-[480px] rounded-2xl border border-hex-ffebf1 bg-surface px-5 py-10 sm:px-12 sm:pt-[47px] sm:pb-[47px]">
        {status === "sent" ? (
          <div className="text-center" role="status">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-hex-d1fae5 text-hex-047857">
              <MailCheck className="size-7" aria-hidden="true" />
            </span>
            <h1 className="mt-[26px] text-2xl font-bold leading-7 text-foreground">Check your inbox</h1>
            <p className="mx-auto mt-2 max-w-[340px] text-sm leading-[23px] text-body">
              If an account exists for <span className="font-medium break-all text-foreground">{sentTo}</span>, you&apos;ll get a link to reset your
              password. The link expires soon, so use it right away.
            </p>
            <button
              type="button"
              onClick={requestLogin}
              className="mt-8 flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-accent dark:bg-[#c73f50] text-base font-semibold text-white transition hover:bg-hex-b23546 active:scale-[0.99]"
            >
              Back to Log in
            </button>
            <button
              type="button"
              onClick={() => {
                setStatus("idle");
                setPreview("default");
              }}
              className="mt-5 cursor-pointer text-sm text-body transition hover:text-brand-accent"
            >
              Didn&apos;t get it? <span className="font-semibold text-brand-accent">Try again</span>
            </button>
          </div>
        ) : (
          <>
            <div className="text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-hex-ffd9dc text-brand-accent">
                <RotateCcwKey className="size-7" aria-hidden="true" />
              </span>
              <h1 className="mt-[26px] text-2xl font-bold leading-7 tracking-[-0.01em] text-foreground">Forgot your password?</h1>
              <p className="mx-auto mt-2 max-w-[340px] text-sm leading-[23px] text-body">
                Don&apos;t worry. Enter your registered email address or phone number and we&apos;ll help you reset your password.
              </p>
            </div>

            <form onSubmit={submit} noValidate className="mt-[33px]">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="reset-identity" className="text-xs font-semibold leading-4 text-foreground">
                  Email Address or Phone Number
                </label>
                <span className="flex items-center gap-1 text-[10px] leading-3 text-brand-accent">
                  <ShieldCheck className="size-3" aria-hidden="true" />
                  Verified
                </span>
              </div>
              <div
                className={`mt-1 flex h-11 items-center gap-2.5 rounded-lg bg-hex-ffebf1 px-3.5 ring-inset transition focus-within:ring-[1.5px] focus-within:ring-brand-accent ${
                  error ? "ring-[1.5px] ring-hex-ba1a1a" : ""
                }`}
              >
                <AtSign className="size-[18px] shrink-0 text-body" aria-hidden="true" />
                <input
                  ref={inputRef}
                  id="reset-identity"
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  value={value}
                  disabled={loading}
                  aria-invalid={!!error}
                  aria-describedby="reset-help"
                  onChange={(e) => {
                    setValue(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter your registered email or phone number"
                  className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-hex-c1aeb2 disabled:opacity-70"
                />
              </div>
              <p
                id="reset-help"
                role={error ? "alert" : undefined}
                className={`mt-[9px] flex gap-1.5 text-xs leading-[18px] ${error ? "text-hex-ba1a1a" : "text-body"}`}
              >
                <Info className="mt-0.5 size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
                <span className="max-w-[270px]">{error ?? "We'll send a secure password reset link to your registered email address."}</span>
              </p>

              <button
                type="submit"
                disabled={loading}
                className="mt-6 flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-accent dark:bg-[#c73f50] text-base font-semibold text-white transition hover:bg-hex-b23546 active:scale-[0.99] disabled:cursor-wait disabled:opacity-80"
              >
                {loading ? (
                  <>
                    <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                    Sending…
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="size-5" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-[56px] text-center text-sm leading-5 text-body">
              Remembered your password?{" "}
              <button type="button" onClick={requestLogin} className="cursor-pointer font-semibold text-brand-accent hover:text-brand-deep">
                Log in
              </button>
            </p>
            <p className="mx-auto mt-[31px] max-w-[280px] text-center text-[10px] leading-[14px] text-body">
              256-bit encrypted verification. For security reasons, account existence is never disclosed.
            </p>
          </>
        )}
      </div>

      {showPreview && (
        <section
          aria-label="Preview visual states"
          className="mx-auto mt-[35px] w-full max-w-[688px] rounded-2xl bg-hex-ffebf1 px-4 pt-3.5 pb-[17px]"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase leading-4 tracking-[0.06em] text-foreground">
              <SlidersHorizontal className="size-4 text-brand-accent" aria-hidden="true" />
              Preview Visual States
            </h2>
            <span className="flex h-[19px] items-center rounded-full bg-surface px-2 text-[10px] leading-3 text-body">QA Controller</span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5">
            {PREVIEWS.map((p) => {
              const active = p.id === preview;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => showState(p.id)}
                  className={`flex h-[26px] cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[11px] font-medium leading-3 transition ${
                    active ? "bg-brand-accent dark:bg-[#c73f50] text-white" : "bg-surface text-foreground hover:text-brand-accent"
                  }`}
                >
                  {active && <span className="size-1.5 rounded-full bg-surface" aria-hidden="true" />}
                  {p.label}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
