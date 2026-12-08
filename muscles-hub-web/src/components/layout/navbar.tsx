"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dumbbell, Menu, X, LogIn, LogOut, UserPlus, User } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { LanguageToggle } from "./language-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const { t, direction } = useLanguage();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const isRtl = direction === "rtl";
  const userRole = (user?.role || "").toLowerCase();

  const getDashboardHref = () => {
    if (!user) return "/";
    if (userRole === "admin") return "/admin";
    if (userRole === "coach") return "/coach";
    return "/trainee";
  };

  interface NavLinkItem {
    label: string;
    href: string;
    exact?: boolean;
  }

  const getNavLinks = (): NavLinkItem[] => {
    if (!isAuthenticated || !user) {
      return [
        { label: t.navDashboard, href: "/", exact: true },
        { label: t.navWorkouts, href: "/login" },
        { label: t.navNutrition, href: "/login" },
        { label: t.navExercises, href: "/login" },
      ];
    }

    if (userRole === "admin") {
      return [
        { label: t.navDashboard, href: "/admin", exact: true },
        { label: isRtl ? "إدارة المستخدمين" : "User Management", href: "/admin/users" },
        { label: isRtl ? "علاقات التدريب" : "Relationships", href: "/admin/relationships" },
        { label: isRtl ? "الشكاوى" : "Complaints", href: "/admin/complaints" },
      ];
    }

    if (userRole === "coach") {
      return [
        { label: t.navDashboard, href: "/coach", exact: true },
        { label: isRtl ? "الطلبات" : "Requests", href: "/coach/requests" },
        { label: isRtl ? "المتدربون" : "Trainees", href: "/coach/trainees" },
        { label: t.navWorkouts, href: "/coach/workouts" },
        { label: t.navExercises, href: "/coach/exercises" },
        { label: t.navNutrition, href: "/coach/nutrition/plans" },
      ];
    }

    // Trainee role
    return [
      { label: t.navDashboard, href: "/trainee", exact: true },
      { label: isRtl ? "دليل المدربين" : "Find Coach", href: "/trainee/coaches" },
      { label: t.navWorkouts, href: "/trainee/workouts" },
      { label: t.navNutrition, href: "/trainee/nutrition/plans" },
      { label: isRtl ? "سجل الوجبات" : "Food Intake", href: "/trainee/nutrition/intake" },
      { label: isRtl ? "فحوصات InBody" : "InBody", href: "/trainee/nutrition/assessments" },
      { label: isRtl ? "الشكاوى" : "Complaints", href: "/trainee/complaints" },
    ];
  };

  const navLinks = getNavLinks();

  const isLinkActive = (item: NavLinkItem) => {
    if (item.exact) {
      return pathname === item.href;
    }
    return pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#343B46] bg-[#090B10]/90 backdrop-blur-md transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo with Metallic Night & Champagne Touch */}
        <Link href="/" className="flex items-center gap-3 group" aria-label={direction === "rtl" ? "منصة ماسلز هب للياقة البدنية" : "Muscles Hub Fitness Platform"}>
          <div className="w-10 h-10 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] shadow-lg shadow-black/40 group-hover:border-[#D6A85F]/50 transition-all duration-200">
            <Dumbbell className="w-5 h-5 -rotate-45" />
          </div>
          <div className="text-start">
            <span className="text-lg font-black tracking-tight text-[#E5E9EF] flex items-center gap-1">
              Muscles<span className="text-[#D6A85F]">Hub</span>
            </span>
            <span className="block text-[10px] text-[#929BA8] font-medium tracking-wide">
              {direction === "rtl" ? "منصة اللياقة البدنية" : "Fitness Platform"}
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
          {navLinks.map((item, idx) => {
            const active = isLinkActive(item);
            return (
              <Link
                key={idx}
                href={item.href}
                className={`px-3 py-1.5 rounded-lg transition-colors duration-200 text-xs sm:text-sm ${
                  active
                    ? "text-[#D6A85F] bg-[#D6A85F]/10 border border-[#D6A85F]/30 font-semibold shadow-sm"
                    : "text-[#929BA8] hover:text-[#E5E9EF] hover:bg-[#171B23] border border-transparent font-medium"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions: Auth Status + Language Toggle + Mobile Hamburger */}
        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <div className="hidden sm:flex items-center gap-2.5">
              <Link
                href={getDashboardHref()}
                className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#171B23] border border-[#343B46] hover:border-[#D6A85F]/40 transition-colors"
              >
                <User className="w-3.5 h-3.5 text-[#D6A85F]" />
                <span className="text-xs font-semibold text-[#E5E9EF] truncate max-w-[120px]">
                  {user.fullName}
                </span>
                <Badge variant="champagne" size="sm">
                  {user.role}
                </Badge>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => logout()}
                className="text-[#929BA8] hover:text-red-400"
                aria-label="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link href="/login">
                <Button variant="outline" size="sm" leftIcon={<LogIn className="w-3.5 h-3.5" />}>
                  {t.navLogin}
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="primary" size="sm" leftIcon={<UserPlus className="w-3.5 h-3.5" />}>
                  {t.navRegister}
                </Button>
              </Link>
            </div>
          )}

          <LanguageToggle />

          {/* Mobile hamburger button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-[#929BA8] hover:text-[#E5E9EF] hover:bg-[#171B23] transition-colors duration-200"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#343B46] bg-[#171B23]/98 backdrop-blur-lg px-4 pt-3 pb-6 space-y-2 animate-in slide-in-from-top-2 duration-200">
          {isAuthenticated && user && (
            <div className="p-3 mb-2 rounded-xl bg-[#090B10] border border-[#343B46] flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[#E5E9EF]">{user.fullName}</div>
                <div className="text-xs text-[#929BA8]">{user.email}</div>
              </div>
              <Badge variant="champagne" size="sm">
                {user.role}
              </Badge>
            </div>
          )}

          {/* Complete list of role-aware navigation links on mobile */}
          <div className="space-y-1">
            {navLinks.map((item, idx) => {
              const active = isLinkActive(item);
              return (
                <Link
                  key={idx}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors duration-200 ${
                    active
                      ? "text-[#D6A85F] bg-[#D6A85F]/10 border border-[#D6A85F]/30"
                      : "text-[#929BA8] hover:text-[#E5E9EF] hover:bg-[#222833]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {!isAuthenticated ? (
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#343B46]/60">
              <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="outline" size="sm" className="w-full">
                  {t.navLogin}
                </Button>
              </Link>
              <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" size="sm" className="w-full">
                  {t.navRegister}
                </Button>
              </Link>
            </div>
          ) : (
            <div className="pt-2 border-t border-[#343B46]/60">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="w-full"
                leftIcon={<LogOut className="w-4 h-4" />}
              >
                {t.navLogout}
              </Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
