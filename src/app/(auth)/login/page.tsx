"use client";

import React, { useState, Suspense } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { useAppDispatch } from "../../../store/hooks";
import { setCredentials } from "../../../store/slices/authSlice";
import { apiClient } from "../../../services/api-client";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginInput = z.infer<typeof loginSchema>;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);

  const redirectUrl = searchParams?.get("redirect") || "/admin/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginInput) => {
    try {
      setLoading(true);
      const res: any = await apiClient.post("/auth/login", data);
      
      // Update Redux state
      dispatch(
        setCredentials({
          user: res.user,
          accessToken: res.accessToken,
        })
      );

      // Write token cookie explicitly for client router redirection security
      document.cookie = `accessToken=${res.accessToken}; path=/; max-age=900; SameSite=Lax`;

      toast.success(`Welcome back, ${res.user.firstName}!`);
      router.push(redirectUrl);
    } catch (err: any) {
      toast.error(err.message || "Failed to authenticate. Check details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-md border border-neutral-200">
      <CardHeader className="space-y-1.5 pb-4 text-center">
        <CardTitle className="text-xl font-bold text-neutral-800">Sign in to Enterprise Console</CardTitle>
        <CardDescription className="text-xs">
          Enter credentials below to access administrative modules.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-4">
          {/* Email Address */}
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-semibold text-neutral-600">Email Address</label>
            <Input
              type="email"
              placeholder="e.g. admin@enterprise.com"
              {...register("email")}
              className={errors.email ? "border-danger-500" : ""}
            />
            {errors.email && (
              <span className="text-xs text-danger-500 font-medium">{errors.email.message}</span>
            )}
          </div>

          {/* Password */}
          <div className="flex flex-col space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-600">Password</label>
              <Link href="/forgot-password" className="text-xxs text-brand-500 hover:underline">
                Forgot password?
              </Link>
            </div>
            <Input
              type="password"
              placeholder="••••••••"
              {...register("password")}
              className={errors.password ? "border-danger-500" : ""}
            />
            {errors.password && (
              <span className="text-xs text-danger-500 font-medium">{errors.password.message}</span>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col space-y-3 pt-2">
          <Button type="submit" className="w-full h-10" disabled={loading}>
            {loading ? "Authenticating session..." : "Sign In"}
          </Button>
          <div className="text-center text-xs text-neutral-400">
            Don't have an account?{" "}
            <Link href="/register" className="text-brand-500 hover:underline">
              Sign up
            </Link>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="text-center py-12 text-sm text-neutral-400">Loading auth portal...</div>}>
      <LoginForm />
    </Suspense>
  );
}
