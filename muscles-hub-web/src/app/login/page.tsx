"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Dumbbell, Lock, Mail, Eye, EyeOff, AlertCircle, ArrowRight, ArrowLeft } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Navbar } from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";

function LoginForm() {
  const { t, direction } = useLanguage();
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get("returnUrl");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage(direction === "rtl" ? "يرجى إدخال البريد الإلكتروني وكلمة المرور" : "Please enter both email and password.");
      return;
    }

    setIsLoading(true);
    try {
      const user = await login({ email: email.trim(), password });
      
      // Determine redirection target with mandatory profile completion enforcement
      const role = user.role.toLowerCase();
      if (role === "admin") {
        router.push(returnUrl && returnUrl.startsWith("/admin") ? returnUrl : "/admin");
      } else if (role === "coach") {
        if (!user.isProfileComplete) {
          router.push("/coach/profile");
        } else if (returnUrl && returnUrl.startsWith("/coach")) {
          router.push(returnUrl);
        } else {
          router.push("/coach");
        }
      } else {
        if (!user.isProfileComplete) {
          router.push("/trainee/profile");
        } else if (returnUrl && returnUrl.startsWith("/trainee")) {
          router.push(returnUrl);
        } else {
          router.push("/trainee");
        }
      }
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <Card className="border-[#343B46] bg-[#171B23] shadow-2xl p-6 sm:p-8">
        <CardHeader className="text-center pb-6">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] shadow-lg mb-4">
            <Dumbbell className="w-6 h-6 -rotate-45" />
          </div>
          <CardTitle className="justify-center text-xl sm:text-2xl font-bold text-[#E5E9EF]">
            {t.loginTitle}
          </CardTitle>
          <CardDescription className="text-center text-[#929BA8] text-xs sm:text-sm mt-1">
            {t.loginSubtitle}
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-2">
          {errorMessage && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300 animate-in fade-in duration-200"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Input
                label={t.loginEmailLabel}
                type="email"
                required
                autoComplete="email"
                placeholder={t.loginEmailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4" />}
                disabled={isLoading}
              />
            </div>

            <div>
              <Input
                label={t.loginPasswordLabel}
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder={t.loginPasswordPlaceholder}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="cursor-pointer text-[#929BA8] hover:text-[#D6A85F] transition-colors p-1 rounded focus:outline-none focus:ring-1 focus:ring-[#D6A85F]/50"
                    aria-label={
                      showPassword
                        ? direction === "rtl"
                          ? "إخفاء كلمة المرور"
                          : "Hide password"
                        : direction === "rtl"
                        ? "إظهار كلمة المرور"
                        : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
                disabled={isLoading}
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2 font-bold tracking-wide"
              isLoading={isLoading}
              rightIcon={direction === "rtl" ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            >
              {isLoading ? t.loginLoading : t.loginSubmit}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center text-xs text-[#929BA8] pt-6 border-t border-[#343B46]/70">
          <span>{t.loginNoAccount}</span>
          <Link
            href="/register"
            className="text-[#D6A85F] hover:text-[#C4954B] font-semibold ms-1 underline-offset-4 hover:underline"
          >
            {t.loginRegisterLink}
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 cinematic-bg">
        <Suspense fallback={<div className="text-center text-[#929BA8]">Loading...</div>}>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
