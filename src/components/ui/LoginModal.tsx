"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Eye, EyeOff } from "lucide-react";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialMode?: "login" | "signup";
}

export function LoginModal({
  isOpen,
  onClose,
  onSuccess,
  initialMode = "login",
}: LoginModalProps) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [mounted, setMounted] = useState(false);
  
  // Form fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("Abc@1234gmail.com");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("••••••");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSuccess) onSuccess();
    onClose();
  };

  const isSignup = mode === "signup";

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs animate-fadeIn select-none overflow-y-auto">
      {/* Backdrop Click */}
      <div
        className="fixed inset-0 cursor-pointer"
        onClick={onClose}
        aria-label="Close modal"
      />

      {/* Outer Layer: Figma w-[680px] for Register, w-[545px] for Login */}
      <div
        className={`relative w-full transition-all duration-300 ${
          isSignup ? "max-w-[680px]" : "max-w-[520px]"
        } bg-gradient-to-br from-pink-950/25 via-pink-100/30 to-red-500/25 p-2 sm:p-2.5 rounded-3xl border border-[#C73F50] shadow-2xl z-10 animate-scaleUp my-auto`}
      >
        {/* Inner White Card: Figma w-[660px] for Register, w-[525px] for Login */}
        <div className="relative w-full bg-white rounded-3xl border border-[#C73F50]/60 px-5 sm:px-8 py-6 sm:py-7 font-['Roboto',sans-serif]">
          
          {/* Centered TixOza Logo */}
          <div className="flex justify-center mb-3">
            <Image
              src="/logo.svg"
              alt="TixOza Logo"
              width={140}
              height={35}
              className="h-7 sm:h-8 w-auto object-contain"
              priority
            />
          </div>

          {/* Modal Header */}
          <div className="text-center space-y-1 mb-4 sm:mb-5">
            <h2 className="text-2xl font-bold text-black tracking-tight font-['Roboto'] leading-6">
              {isSignup ? "Create an Account" : "Welcome Back !"}
            </h2>
            <p className="text-xs text-neutral-500 font-normal font-['Roboto'] leading-3">
              {isSignup
                ? "Sign up to explore live events and book tickets"
                : "Sign in to access your unified inbox"}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
            
            {isSignup ? (
              /* ================== SIGNUP / REGISTER FIELDS ================== */
              <>
                {/* Row 1: Full Name & Email Address (2 columns on sm+) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div className="space-y-1 text-left">
                    <label className="block text-sm font-medium text-black leading-4 font-['Roboto']">
                      Full Name
                    </label>
                    <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center focus-within:ring-1 focus-within:ring-[#C73F50] transition-all">
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full bg-transparent text-xs text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-3"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 text-left">
                    <label className="block text-sm font-medium text-black leading-4 font-['Roboto']">
                      Email Address
                    </label>
                    <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center focus-within:ring-1 focus-within:ring-[#C73F50] transition-all">
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="w-full bg-transparent text-xs text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-3"
                      />
                    </div>
                  </div>
                </div>

                {/* Row 2: Phone Number (Full Width w-[620px]) */}
                <div className="space-y-1 text-left">
                  <label className="block text-sm font-medium text-black leading-4 font-['Roboto']">
                    Phone Number
                  </label>
                  <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center focus-within:ring-1 focus-within:ring-[#C73F50] transition-all">
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter your phone number"
                      className="w-full bg-transparent text-xs text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-3"
                    />
                  </div>
                </div>

                {/* Row 3: Password & Confirm Password (2 columns on sm+) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div className="space-y-1 text-left">
                    <label className="block text-sm font-medium text-black leading-4 font-['Roboto']">
                      Password
                    </label>
                    <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center justify-between focus-within:ring-1 focus-within:ring-[#C73F50] transition-all">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a password"
                        className="w-full bg-transparent text-xs text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-3"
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
                  </div>

                  <div className="space-y-1 text-left">
                    <label className="block text-sm font-medium text-black leading-4 font-['Roboto']">
                      Confirm Password
                    </label>
                    <div className="w-full h-10 bg-pink-100 rounded-md px-3.5 flex items-center justify-between focus-within:ring-1 focus-within:ring-[#C73F50] transition-all">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm your password"
                        className="w-full bg-transparent text-xs text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-3"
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
                  </div>
                </div>
              </>
            ) : (
              /* ================== LOGIN FIELDS ================== */
              <>
                {/* Email Field */}
                <div className="space-y-1 text-left">
                  <label className="block text-sm font-medium text-black leading-4 font-['Roboto']">
                    Email
                  </label>
                  <div className="w-full h-10 bg-[#FFEAF0] rounded-md px-3.5 flex items-center focus-within:ring-1 focus-within:ring-[#C73F50] transition-all">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Abc@1234gmail.com"
                      className="w-full bg-transparent text-xs text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-3"
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-1 text-left">
                  <label className="block text-sm font-medium text-black leading-4 font-['Roboto']">
                    Password
                  </label>
                  <div className="w-full h-10 bg-[#FFEAF0] rounded-md px-3.5 flex items-center justify-between focus-within:ring-1 focus-within:ring-[#C73F50] transition-all">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full bg-transparent text-xs text-neutral-800 placeholder-neutral-500 outline-none font-['Roboto'] leading-3"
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
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between pt-0.5 text-xs text-neutral-500 font-['Roboto']">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded-xs accent-[#C73F50] border border-[#C73F50] cursor-pointer"
                    />
                    <span className="leading-3">Remember me</span>
                  </label>

                  <button
                    type="button"
                    className="text-neutral-500 hover:text-[#C73F50] transition-colors cursor-pointer leading-3"
                  >
                    Forgot Password?
                  </button>
                </div>
              </>
            )}

            {/* Submit Button: w-[620px] h-10 bg-linear-32 from-pink-950 from 30% to-red-500 rounded-3xl */}
            <div className="pt-2">
              <button
                type="submit"
                className="w-full h-10 rounded-3xl bg-[linear-gradient(97deg,#421824_30%,#C73F50_100%)] text-white text-sm font-bold shadow-md hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center cursor-pointer font-['Roboto'] leading-4"
              >
                {isSignup ? "Sign up" : "Log in"}
              </button>
            </div>

            {/* Divider: Or Continue With */}
            <div className="relative flex items-center justify-center my-3">
              <div className="flex-1 h-[1px] bg-gradient-to-r from-transparent to-neutral-300" />
              <span className="px-3 text-xs text-neutral-500 font-normal whitespace-nowrap font-['Roboto'] leading-3">
                Or Continue With
              </span>
              <div className="flex-1 h-[1px] bg-gradient-to-l from-transparent to-neutral-300" />
            </div>

            {/* Google Button: w-[620px] h-10 bg-pink-100 rounded-3xl border border-red-500 */}
            <button
              type="button"
              onClick={() => {
                if (onSuccess) onSuccess();
                onClose();
              }}
              className="w-full h-10 rounded-3xl bg-pink-100 border border-red-500 flex items-center justify-center gap-2.5 hover:bg-rose-100/80 active:scale-[0.99] transition-all cursor-pointer shadow-2xs"
            >
              {/* Google G Icon */}
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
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
              <span className="text-sm font-bold text-black font-['Roboto'] leading-4">
                Google
              </span>
            </button>

            {/* Toggle Mode Footer */}
            <div className="text-center pt-2 text-xs font-['Roboto'] leading-3">
              {isSignup ? (
                <span className="text-black">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("login")}
                    className="text-red-500 font-bold hover:underline cursor-pointer"
                  >
                    Log in
                  </button>
                </span>
              ) : (
                <span className="text-black">
                  Don’t have account?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("signup")}
                    className="text-red-500 font-bold hover:underline cursor-pointer"
                  >
                    Sign Up
                  </button>
                </span>
              )}
            </div>

          </form>

        </div>
      </div>
    </div>,
    document.body
  );
}
