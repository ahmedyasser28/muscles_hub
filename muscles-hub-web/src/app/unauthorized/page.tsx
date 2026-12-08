"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, ArrowRight, LogOut } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Navbar } from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";

export default function UnauthorizedPage() {
  const { t, direction } = useLanguage();
  const { user, logout } = useAuth();

  const getSafeReturnUrl = () => {
    if (!user) return "/login";
    const role = user.role.toLowerCase();
    if (role === "admin") return "/admin";
    if (role === "coach") return "/coach";
    return "/trainee";
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 cinematic-bg">
        <div className="w-full max-w-lg mx-auto">
          <Card className="border-amber-500/30 bg-[#171B23] shadow-2xl p-6 sm:p-8 text-center">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg mb-3">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <CardTitle className="justify-center text-2xl font-bold text-[#E5E9EF]">
                {t.unauthorizedTitle}
              </CardTitle>
              <CardDescription className="text-center text-[#929BA8] text-sm mt-2 leading-relaxed">
                {t.unauthorizedDesc}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {user && (
                <div className="p-4 rounded-xl bg-[#090B10] border border-[#343B46] space-y-2 text-start">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#929BA8]">Current Account</span>
                    <Badge variant="champagne" size="sm">
                      {user.role}
                    </Badge>
                  </div>
                  <div className="text-sm font-semibold text-[#E5E9EF]">{user.fullName}</div>
                  <div className="text-xs text-[#929BA8] font-mono">{user.email}</div>
                </div>
              )}
            </CardContent>

            <CardFooter className="justify-center gap-3 pt-6 border-t border-[#343B46]/70 flex-wrap">
              <Link href={getSafeReturnUrl()}>
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={direction === "rtl" ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
                >
                  {t.unauthorizedReturn}
                </Button>
              </Link>
              {user && (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => logout()}
                  leftIcon={<LogOut className="w-4 h-4" />}
                >
                  {t.navLogout}
                </Button>
              )}
            </CardFooter>
          </Card>
        </div>
      </main>
    </div>
  );
}
