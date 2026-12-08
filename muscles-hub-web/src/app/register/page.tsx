"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus, User, Mail, Lock, Eye, EyeOff, AlertCircle, Info, ArrowRight, ArrowLeft } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Navbar } from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";

export default function RegisterPage() {
  const { t, direction } = useLanguage();
  const { register } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setErrorMessage(direction === "rtl" ? "يرجى ملء جميع الحقول المطلوبة" : "Please fill in all required fields.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage(direction === "rtl" ? "كلمة المرور يجب أن لا تقل عن 6 أحرف" : "Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage(t.registerPasswordMismatch);
      return;
    }

    setIsLoading(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });

      // Mandatory Profile Completion: New trainees navigate directly to profile setup
      router.push("/trainee/profile");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 cinematic-bg">
        <div className="w-full max-w-md mx-auto">
          <Card className="border-[#343B46] bg-[#171B23] shadow-2xl p-6 sm:p-8">
            <CardHeader className="text-center pb-6">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] shadow-lg mb-4">
                <UserPlus className="w-6 h-6" />
              </div>
              <CardTitle className="justify-center text-xl sm:text-2xl font-bold text-[#E5E9EF]">
                {t.registerTitle}
              </CardTitle>
              <CardDescription className="text-center text-[#929BA8] text-xs sm:text-sm mt-1">
                {t.registerSubtitle}
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-2">
              {/* Notice that public registration is for Trainee membership */}
              <div className="mb-5 p-3 rounded-xl bg-[#222833] border border-[#343B46] flex items-start gap-2.5 text-xs text-[#AEB7C2]">
                <Info className="w-4 h-4 text-[#D6A85F] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{t.registerTraineeNotice}</span>
              </div>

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
                    label={t.registerFullNameLabel}
                    type="text"
                    required
                    autoComplete="name"
                    placeholder={t.registerFullNamePlaceholder}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    leftIcon={<User className="w-4 h-4" />}
                    disabled={isLoading}
                  />
                </div>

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
                    autoComplete="new-password"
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

                <div>
                  <Input
                    label={t.registerConfirmPasswordLabel}
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    placeholder={t.registerConfirmPasswordPlaceholder}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    leftIcon={<Lock className="w-4 h-4" />}
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="cursor-pointer text-[#929BA8] hover:text-[#D6A85F] transition-colors p-1 rounded focus:outline-none focus:ring-1 focus:ring-[#D6A85F]/50"
                        aria-label={
                          showConfirmPassword
                            ? direction === "rtl"
                              ? "إخفاء تأكيد كلمة المرور"
                              : "Hide confirm password"
                            : direction === "rtl"
                            ? "إظهار تأكيد كلمة المرور"
                            : "Show confirm password"
                        }
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                  {isLoading ? t.registerLoading : t.registerSubmit}
                </Button>
              </form>
            </CardContent>

            <CardFooter className="justify-center text-xs text-[#929BA8] pt-6 border-t border-[#343B46]/70">
              <span>{t.registerHaveAccount}</span>
              <Link
                href="/login"
                className="text-[#D6A85F] hover:text-[#C4954B] font-semibold ms-1 underline-offset-4 hover:underline"
              >
                {t.registerLoginLink}
              </Link>
            </CardFooter>
          </Card>
        </div>
      </main>
    </div>
  );
}
