"use client";

import React, { useCallback, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Eye, EyeOff, Loader2, MailCheck, Store, User } from "lucide-react";
import { toast } from "sonner";
import { getMe, login, register, requestPasswordReset, resendVerification, startGoogleSignIn, type SignupRole } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { homeFor, isOrganizer, ORGANIZER_DASHBOARD, ORGANIZER_ONBOARD, ORGANIZER_PROFILE, rememberOrganizerSignup, takeOrganizerSignup } from "@/lib/organizer";
import { onboardOrganizer } from "@/lib/api/organizers";
import { ME_QUERY_KEY } from "@/lib/session";
import { emailSchema, onboardSchema } from "@/lib/validation";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";
import { useFitVisibleScreen } from "@/lib/useFitVisibleScreen";

type Mode = "login" | "signup" | "forgot";

const ROLES: { value: SignupRole; label: string; hint: string; icon: React.ElementType }[] = [
  { value: "attendee", label: "Attendee", hint: "Book tickets", icon: User },
  { value: "organizer", label: "Organizer", hint: "Host events", icon: Store },
];

/** Picture-card radio group: who the new account is for. */
function RoleSelect({ value, onChange }: { value: SignupRole; onChange: (role: SignupRole) => void }) {
  return (
    <fieldset className="text-left">
      <legend className="mb-1.5 block text-sm font-medium leading-4 text-foreground font-['Roboto']">Select Your Role</legend>
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {ROLES.map(({ value: role, label, hint, icon: Icon }) => {
          const selected = value === role;
          return (
            <label
              key={role}
              className={`relative flex cursor-pointer items-center gap-2.5 rounded-xl border-[1.5px] px-3 py-2.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-accent/40 ${
                selected ? "border-brand-accent bg-blush" : "border-neutral-200 bg-surface hover:border-brand-accent/40"
              }`}
            >
              <input type="radio" name="signup-role" value={role} checked={selected} onChange={() => onChange(role)} className="sr-only" />
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#421824_0%,var(--color-brand-accent)_100%)] text-white">
                <Icon className="size-[18px]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-4 text-foreground">{label}</span>
                <span className="block text-[11px] leading-4 text-neutral-500">{hint}</span>
              </span>
              {selected && (
                <span className="absolute right-2 top-2 grid size-4 place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] text-white" aria-hidden="true">
                  <Check className="size-2.5 stroke-[3]" />
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after a successful login (the session is already stored). */
  onSuccess?: () => void;
  initialMode?: "login" | "signup";
}

const UNVERIFIED = /verify your email/i;

/** The token endpoint's wording for a wrong email or password; it doesn't say which, and neither should we. */
const WRONG_CREDENTIALS = /no active account|given credentials/i;

const errorText = (err: unknown) => {
  if (!(err instanceof ApiError)) return "Something went wrong. Please check your connection and try again.";
  return WRONG_CREDENTIALS.test(err.message) ? "Incorrect email or password" : err.message;
};

/** Inline message under a field; `id` is the input's id. */
function FieldError({ id, errors }: { id: string; errors: Record<string, string> }) {
  if (!errors[id]) return null;
  return (
    <p id={`${id}-error`} className="text-[11px] leading-4 text-red-600">
      {errors[id]}
    </p>
  );
}

/** Success screen shown instead of the form, e.g. "check your inbox". */
interface Notice {
  title: string;
  body: string;
  /** Offer to resend the verification link to this address */
  resendTo?: string;
}

export function LoginModal({
  isOpen,
  onClose,
  onSuccess,
  initialMode = "login",
}: LoginModalProps) {
  const queryClient = useQueryClient();
  const overlayRef = useFitVisibleScreen<HTMLDivElement>();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Form fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [signupRole, setSignupRole] = useState<SignupRole>("attendee");
  const [organizationName, setOrganizationName] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** By input id */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  /** Login was refused because the email isn't verified yet */
  const [needsVerification, setNeedsVerification] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [resent, setResent] = useState(false);
  /** The browser is on its way to Google. */
  const [googleLeaving, setGoogleLeaving] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Back from Google's page restores this one from the back/forward cache: make the button usable again.
    const onShow = (e: PageTransitionEvent) => e.persisted && setGoogleLeaving(false);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const continueWithGoogle = () => {
    setGoogleLeaving(true);
    const here = window.location.pathname + window.location.search;
    startGoogleSignIn({
      // Come back to this page, unless it's an auth page that only made sense once.
      returnTo: /^\/(auth|verify-email|reset-password)(\/|$)/.test(window.location.pathname) ? "/" : here,
      organizer: mode === "signup" && signupRole === "organizer",
      organizationName: mode === "signup" && signupRole === "organizer" ? organizationName.trim() : undefined,
    });
  };

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // The next opening starts clean; the typed email is kept for convenience.
  const close = useCallback(() => {
    setError(null);
    setFieldErrors({});
    setNotice(null);
    setNeedsVerification(false);
    setResent(false);
    setPassword("");
    setConfirmPassword("");
    onClose();
  }, [onClose]);

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, close]);

  if (!isOpen || !mounted) return null;

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setFieldErrors({});
    setNeedsVerification(false);
  };

  const validateFields = () => {
    const errors: Record<string, string> = {};
    if (!email.trim()) errors["auth-email"] = "Enter your email";
    else if (!emailSchema.safeParse(email).success) errors["auth-email"] = "Enter a valid email address";
    if (mode === "login" && !password) errors["auth-password"] = "Enter your password";
    if (mode === "signup") {
      if (!fullName.trim()) errors["auth-name"] = "Enter your full name";
      if (signupRole === "organizer") {
        const org = onboardSchema.safeParse({ organization_name: organizationName });
        if (!org.success) errors["auth-org"] = org.error.issues[0]?.message ?? "Enter your organization name";
      }
      if (phone.trim() && !/^[0-9+ ]{7,15}$/.test(phone.trim())) errors["auth-phone"] = "Enter a valid phone number";
      if (password.length < 8) errors["auth-password"] = "Use at least 8 characters";
      if (password !== confirmPassword) errors["auth-confirm"] = "Passwords do not match";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const invalidProps = (id: string) => ({
    "aria-invalid": !!fieldErrors[id],
    "aria-describedby": fieldErrors[id] ? `${id}-error` : undefined,
  });

  /**
   * First login after signing up as an organizer: create the organizer profile with the name given on the sign-up
   * form (POST organizers/onboard/), so nobody has to type it twice. If that fails, the form on the organizer page
   * takes over with the error shown there.
   */
  const finishOrganizerSignup = async (organization_name: string) => {
    try {
      await onboardOrganizer({ organization_name });
      await queryClient.invalidateQueries({ queryKey: ["organizer"] });
      // The role can change a moment after onboarding; the fresh profile decides where to go.
      const fresh = await queryClient.fetchQuery({ queryKey: ME_QUERY_KEY, queryFn: getMe, staleTime: 0 }).catch(() => null);
      toast.success(`Organizer profile created for ${organization_name}`);
      const next = isOrganizer(fresh) ? ORGANIZER_PROFILE : ORGANIZER_DASHBOARD;
      startNavigationProgress(next);
      router.push(next);
    } catch (err) {
      toast.error(`Couldn't create the organizer profile: ${errorText(err)}`);
      startNavigationProgress(ORGANIZER_ONBOARD);
      router.push(ORGANIZER_ONBOARD);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsVerification(false);

    if (!validateFields()) return;

    setBusy(true);
    try {
      if (mode === "login") {
        // Drop any previous user's data before the new tokens enable the account queries;
        // clearing afterwards would orphan the fetches the login just started.
        queryClient.removeQueries({ queryKey: ["attendee"] });
        queryClient.removeQueries({ queryKey: ME_QUERY_KEY });
        await login(email.trim(), password, rememberMe);
        // Public lists carry the per-user is_saved flag.
        queryClient.invalidateQueries({ queryKey: ["events"] });
        // Organizers land on their dashboard; a failed profile fetch just keeps them where they are.
        const me = await queryClient.fetchQuery({ queryKey: ME_QUERY_KEY, queryFn: getMe }).catch(() => null);
        onSuccess?.();
        close();
        toast.success("Logged in successfully");
        // Read (and forget) an organizer sign-up from this device before anything else.
        const organizerSignup = takeOrganizerSignup(email);
        if (isOrganizer(me)) {
          startNavigationProgress(homeFor(me));
          router.push(homeFor(me));
        } else if (me && organizerSignup?.organizationName) {
          await finishOrganizerSignup(organizerSignup.organizationName);
        } else if (me && (organizerSignup || me.signup_role === "organizer")) {
          // Chose Organizer but no organization name is known here (another device, or the backend remembered it):
          // the "Become an organizer" form asks for it.
          startNavigationProgress(ORGANIZER_ONBOARD);
          router.push(ORGANIZER_ONBOARD);
        }
      } else if (mode === "signup") {
        const organizer = signupRole === "organizer";
        await register({
          name: fullName.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          role: signupRole,
          organization_name: organizer ? organizationName.trim() : undefined,
        });
        if (organizer) rememberOrganizerSignup(email, organizationName);
        setNotice({
          title: "Verify your email",
          body:
            signupRole === "organizer"
              ? `We sent a verification link to ${email.trim()}. Open it, then log in: we'll create the organizer profile for ${organizationName.trim()} straight away.`
              : `We sent a verification link to ${email.trim()}. Open it to activate your account, then log in.`,
          resendTo: email.trim(),
        });
        setMode("login");
        setPassword("");
        setConfirmPassword("");
      } else {
        await requestPasswordReset(email.trim());
        setNotice({
          title: "Check your inbox",
          body: `If an account exists for ${email.trim()}, you'll get a link to reset your password.`,
        });
        setMode("login");
      }
    } catch (err) {
      const message = errorText(err);
      setError(message);
      setNeedsVerification(mode === "login" && UNVERIFIED.test(message));
    } finally {
      setBusy(false);
    }
  };

  const resend = async (to: string) => {
    setBusy(true);
    try {
      await resendVerification(to);
      setResent(true);
      setError(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const isSignup = mode === "signup";
  const isForgot = mode === "forgot";

  return createPortal(
    <div ref={overlayRef} className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs animate-fadeIn select-none overflow-y-auto">
      {/* Backdrop Click */}
      <div
        className="fixed inset-0 cursor-pointer"
        onClick={close}
        aria-label="Close modal"
      />

      {/* Outer Layer: Figma w-[680px] for Register, w-[545px] for Login */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className={`relative w-full transition-all duration-300 ${
          isSignup && !notice ? "max-w-[680px]" : "max-w-[520px]"
        } bg-gradient-to-br from-pink-950/25 dark:from-[#510424]/25 via-pink-100/30 to-red-500/25 p-2 sm:p-2.5 rounded-3xl border border-brand-accent shadow-2xl z-10 animate-scaleUp my-auto`}
      >
        {/* Inner White Card: Figma w-[660px] for Register, w-[525px] for Login */}
        <div className="relative w-full bg-surface rounded-3xl border border-brand-accent/60 px-5 sm:px-8 py-6 sm:py-7 font-['Roboto',sans-serif] select-text">

          {/* Centered TixOza Logo */}
          <div className="flex justify-center mb-3">
            <Image
              src="/logo.svg"
              alt="TixOza Logo"
              width={140}
              height={35}
              className="h-7 sm:h-8 w-auto object-contain dark:hidden"
              priority
            />
            <Image
              src="/logo-dark.svg"
              alt="TixOza Logo"
              width={140}
              height={35}
              className="h-7 sm:h-8 w-auto object-contain hidden dark:inline"
            />
          </div>

          {notice ? (
            /* ================== SUCCESS NOTICE ================== */
            <div className="text-center" aria-live="polite">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-rose-50 text-brand-accent">
                <MailCheck className="size-6" aria-hidden="true" />
              </span>
              <h2 id="auth-title" className="mt-3 text-xl font-bold text-foreground">{notice.title}</h2>
              <p className="mt-2 text-sm leading-5 text-neutral-600">{notice.body}</p>
              {error && <p role="alert" className="mt-3 text-xs text-red-600">{error}</p>}
              {notice.resendTo && (
                <p className="mt-3 text-xs text-neutral-500">
                  {resent ? (
                    "A new link is on its way."
                  ) : (
                    <>
                      Didn&apos;t get it?{" "}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => resend(notice.resendTo!)}
                        className="font-bold text-red-500 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        Resend link
                      </button>
                    </>
                  )}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  setError(null);
                  setResent(false);
                }}
                className="mt-5 w-full h-10 rounded-3xl bg-[linear-gradient(97deg,#421824_30%,var(--color-brand-accent)_100%)] text-white text-sm font-bold shadow-md hover:opacity-95 cursor-pointer"
              >
                Back to Log in
              </button>
            </div>
          ) : (
          <>
          {/* Modal Header */}
          <div className="text-center space-y-1 mb-4 sm:mb-5">
            <h2 id="auth-title" className="text-2xl font-bold text-foreground tracking-tight font-['Roboto'] leading-6">
              {isSignup ? "Create an Account" : isForgot ? "Reset Password" : "Welcome Back!"}
            </h2>
            <p className="text-xs text-neutral-500 font-normal font-['Roboto'] leading-3">
              {isSignup
                ? "Sign up to explore live events and book tickets"
                : isForgot
                  ? "Enter your email and we'll send you a reset link"
                  : "Sign in to access your tickets and saved events"}
            </p>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            onChange={(e) => {
              const { id } = e.target;
              if (fieldErrors[id]) setFieldErrors(Object.fromEntries(Object.entries(fieldErrors).filter(([key]) => key !== id)));
            }}
            noValidate
            className="space-y-3.5 sm:space-y-4"
            aria-busy={busy}
          >

            {isSignup ? (
              /* ================== SIGNUP / REGISTER FIELDS ================== */
              <>
                <RoleSelect value={signupRole} onChange={setSignupRole} />

                {signupRole === "organizer" && (
                  <div className="space-y-1 text-left">
                    <label htmlFor="auth-org" className="block text-sm font-medium text-foreground leading-4 font-['Roboto']">
                      Organization Name
                    </label>
                    <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center focus-within:ring-1 focus-within:ring-brand-accent transition-all">
                      <input
                        id="auth-org"
                        type="text"
                        required
                        {...invalidProps("auth-org")}
                        autoComplete="organization"
                        value={organizationName}
                        onChange={(e) => setOrganizationName(e.target.value)}
                        placeholder="Your company, club or brand"
                        className="h-full w-full bg-transparent text-base sm:text-sm text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-normal"
                      />
                    </div>
                    <FieldError id="auth-org" errors={fieldErrors} />
                  </div>
                )}

                {/* Row 1: Full Name & Email Address (2 columns on sm+) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div className="space-y-1 text-left">
                    <label htmlFor="auth-name" className="block text-sm font-medium text-foreground leading-4 font-['Roboto']">
                      Full Name
                    </label>
                    <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center focus-within:ring-1 focus-within:ring-brand-accent transition-all">
                      <input
                        id="auth-name"
                        type="text"
                        required
                        {...invalidProps("auth-name")}
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="h-full w-full bg-transparent text-base sm:text-sm text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-normal"
                      />
                    </div>
                    <FieldError id="auth-name" errors={fieldErrors} />
                  </div>

                  <div className="space-y-1 text-left">
                    <label htmlFor="auth-email" className="block text-sm font-medium text-foreground leading-4 font-['Roboto']">
                      Email Address
                    </label>
                    <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center focus-within:ring-1 focus-within:ring-brand-accent transition-all">
                      <input
                        id="auth-email"
                        type="email"
                        required
                        {...invalidProps("auth-email")}
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="h-full w-full bg-transparent text-base sm:text-sm text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-normal"
                      />
                    </div>
                    <FieldError id="auth-email" errors={fieldErrors} />
                  </div>
                </div>

                {/* Row 2: Phone Number (Full Width w-[620px]) */}
                <div className="space-y-1 text-left">
                  <label htmlFor="auth-phone" className="block text-sm font-medium text-foreground leading-4 font-['Roboto']">
                    Phone Number <span className="font-normal text-neutral-400">(optional)</span>
                  </label>
                  <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center focus-within:ring-1 focus-within:ring-brand-accent transition-all">
                    <input
                      id="auth-phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      {...invalidProps("auth-phone")}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter your phone number"
                      className="h-full w-full bg-transparent text-base sm:text-sm text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-normal"
                    />
                  </div>
                  <FieldError id="auth-phone" errors={fieldErrors} />
                </div>

                {/* Row 3: Password & Confirm Password (2 columns on sm+) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div className="space-y-1 text-left">
                    <label htmlFor="auth-password" className="block text-sm font-medium text-foreground leading-4 font-['Roboto']">
                      Password
                    </label>
                    <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center justify-between focus-within:ring-1 focus-within:ring-brand-accent transition-all">
                      <input
                        id="auth-password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={8}
                        {...invalidProps("auth-password")}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a password"
                        className="h-full w-full bg-transparent text-base sm:text-sm text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-normal"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-neutral-500 hover:text-neutral-700 ml-2 focus:outline-none cursor-pointer p-0.5"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <EyeOff className="w-3.5 h-3.5 text-neutral-500" />
                        ) : (
                          <Eye className="w-3.5 h-3.5 text-neutral-500" />
                        )}
                      </button>
                    </div>
                    <FieldError id="auth-password" errors={fieldErrors} />
                  </div>

                  <div className="space-y-1 text-left">
                    <label htmlFor="auth-confirm" className="block text-sm font-medium text-foreground leading-4 font-['Roboto']">
                      Confirm Password
                    </label>
                    <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center justify-between focus-within:ring-1 focus-within:ring-brand-accent transition-all">
                      <input
                        id="auth-confirm"
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        {...invalidProps("auth-confirm")}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm your password"
                        className="h-full w-full bg-transparent text-base sm:text-sm text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-normal"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="text-neutral-500 hover:text-neutral-700 ml-2 focus:outline-none cursor-pointer p-0.5"
                        aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-3.5 h-3.5 text-neutral-500" />
                        ) : (
                          <Eye className="w-3.5 h-3.5 text-neutral-500" />
                        )}
                      </button>
                    </div>
                    <FieldError id="auth-confirm" errors={fieldErrors} />
                  </div>
                </div>
              </>
            ) : (
              /* ================== LOGIN / FORGOT FIELDS ================== */
              <>
                {/* Email Field */}
                <div className="space-y-1 text-left">
                  <label htmlFor="auth-email" className="block text-sm font-medium text-foreground leading-4 font-['Roboto']">
                    Email
                  </label>
                  <div className="w-full h-10 bg-brand-pink rounded-md px-3.5 flex items-center focus-within:ring-1 focus-within:ring-brand-accent transition-all">
                    <input
                      id="auth-email"
                      type="email"
                      required
                      {...invalidProps("auth-email")}
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-full w-full bg-transparent text-base sm:text-sm text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-normal"
                    />
                  </div>
                  <FieldError id="auth-email" errors={fieldErrors} />
                </div>

                {!isForgot && (
                  <>
                    {/* Password Field */}
                    <div className="space-y-1 text-left">
                      <label htmlFor="auth-password" className="block text-sm font-medium text-foreground leading-4 font-['Roboto']">
                        Password
                      </label>
                      <div className="w-full h-10 bg-brand-pink rounded-md px-3.5 flex items-center justify-between focus-within:ring-1 focus-within:ring-brand-accent transition-all">
                        <input
                          id="auth-password"
                          type={showPassword ? "text" : "password"}
                          required
                          {...invalidProps("auth-password")}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••"
                          className="h-full w-full bg-transparent text-base sm:text-sm text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-normal"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="text-neutral-500 hover:text-neutral-700 ml-2 focus:outline-none cursor-pointer p-0.5"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? (
                            <EyeOff className="w-3.5 h-3.5 text-neutral-500" />
                          ) : (
                            <Eye className="w-3.5 h-3.5 text-neutral-500" />
                          )}
                        </button>
                      </div>
                      <FieldError id="auth-password" errors={fieldErrors} />
                    </div>

                    {/* Remember Me & Forgot Password */}
                    <div className="flex items-center justify-between pt-0.5 text-xs text-neutral-500 font-['Roboto']">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-3.5 h-3.5 rounded-xs accent-brand-accent border border-brand-accent cursor-pointer"
                        />
                        <span className="leading-3">Remember me</span>
                      </label>

                      <Link
                        href="/forgot-password"
                        onClick={close}
                        className="text-neutral-500 hover:text-brand-accent transition-colors cursor-pointer leading-3"
                      >
                        Forgot Password?
                      </Link>
                    </div>
                  </>
                )}
              </>
            )}

            {error && (
              <div role="alert" className="rounded-md bg-red-50 px-3 py-2 text-left text-xs leading-4 text-red-700">
                {error}
                {needsVerification && (
                  <>
                    {" "}
                    {resent ? (
                      <span className="font-semibold">A new verification link is on its way.</span>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => resend(email.trim())}
                        className="font-bold underline cursor-pointer disabled:opacity-50"
                      >
                        Resend verification link
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Submit Button: w-[620px] h-10 bg-linear-32 from-pink-950 dark:from-[#510424] from 30% to-red-500 rounded-3xl */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={busy}
                className="w-full h-10 rounded-3xl bg-[linear-gradient(97deg,#421824_30%,var(--color-brand-accent)_100%)] text-white text-sm font-bold shadow-md hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer font-['Roboto'] leading-4 disabled:opacity-70 disabled:cursor-wait"
              >
                {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                {isSignup ? "Sign up" : isForgot ? "Send reset link" : "Log in"}
              </button>
            </div>

            {isForgot ? (
              <div className="text-center pt-2 text-xs font-['Roboto'] leading-3">
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="text-red-500 font-bold hover:underline cursor-pointer"
                >
                  Back to Log in
                </button>
              </div>
            ) : (
              <>
                {/* Divider: Or Continue With */}
                <div className="relative flex items-center justify-center my-3">
                  <div className="flex-1 h-[1px] bg-gradient-to-r from-transparent to-neutral-300" />
                  <span className="px-3 text-xs text-neutral-500 font-normal whitespace-nowrap font-['Roboto'] leading-3">
                    Or Continue With
                  </span>
                  <div className="flex-1 h-[1px] bg-gradient-to-l from-transparent to-neutral-300" />
                </div>

                {/* Google Button: w-[620px] h-10 bg-pink-100 rounded-3xl border border-red-500 */}
                {/* Full-page trip to Google; /auth/google/callback finishes the sign-in and brings the person back here. */}
                <button
                  type="button"
                  onClick={continueWithGoogle}
                  disabled={googleLeaving}
                  className="w-full h-10 rounded-3xl bg-pink-100 border border-red-500 flex items-center justify-center gap-2.5 shadow-2xs transition-colors hover:bg-pink-200 cursor-pointer disabled:cursor-wait disabled:opacity-70"
                >
                  {/* Google G Icon */}
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span className="text-sm font-bold text-foreground font-['Roboto'] leading-4">
                    {googleLeaving ? "Opening Google…" : "Google"}
                  </span>
                </button>

                {/* Toggle Mode Footer */}
                <div className="text-center pt-2 text-xs font-['Roboto'] leading-3">
                  {isSignup ? (
                    <span className="text-foreground">
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => switchMode("login")}
                        className="text-red-500 font-bold hover:underline cursor-pointer"
                      >
                        Log in
                      </button>
                    </span>
                  ) : (
                    <span className="text-foreground">
                      Don’t have an account?{" "}
                      <button
                        type="button"
                        onClick={() => switchMode("signup")}
                        className="text-red-500 font-bold hover:underline cursor-pointer"
                      >
                        Sign Up
                      </button>
                    </span>
                  )}
                </div>
              </>
            )}

          </form>
          </>
          )}

        </div>
      </div>
    </div>,
    document.body
  );
}
