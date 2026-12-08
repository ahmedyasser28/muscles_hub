"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Dumbbell,
  Apple,
  Users,
  UserCircle,
  ShieldCheck,
  LogOut,
  FolderPlus,
  Scale,
  Calculator,
  UtensilsCrossed,
  Inbox,
  Search,
  UserCheck,
  FileWarning,
  Link2,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Badge } from "@/components/ui/badge";

export function Sidebar({ className = "" }: { className?: string }) {
  const { direction } = useLanguage();
  const { user, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();

  const isRtl = direction === "rtl";
  const userRole = (user?.role || "").toLowerCase();

  const getNavItems = () => {
    if (userRole === "coach") {
      return [
        {
          label: isRtl ? "لوحة التحكم" : "Dashboard",
          icon: LayoutDashboard,
          href: "/coach",
          exact: true,
        },
        {
          label: isRtl ? "طلبات التدريب" : "Athlete Requests",
          icon: Inbox,
          href: "/coach/requests",
        },
        {
          label: isRtl ? "المتدربون المشتركون" : "My Trainees",
          icon: Users,
          href: "/coach/trainees",
        },
        {
          label: isRtl ? "الخطط التدريبية" : "Workout Plans",
          icon: Dumbbell,
          href: "/coach/workouts",
        },
        {
          label: isRtl ? "مكتبة التمارين" : "Exercise Library",
          icon: FolderPlus,
          href: "/coach/exercises",
        },
        {
          label: isRtl ? "فحوصات InBody" : "InBody Assessments",
          icon: Scale,
          href: "/coach/nutrition/assessments",
        },
        {
          label: isRtl ? "حساب السعرات" : "Nutrition Calculations",
          icon: Calculator,
          href: "/coach/nutrition/calculations",
        },
        {
          label: isRtl ? "الخطط الغذائية" : "Nutrition Plans",
          icon: Apple,
          href: "/coach/nutrition/plans",
        },
        {
          label: isRtl ? "الملف الشخصي" : "Coach Profile",
          icon: UserCircle,
          href: "/coach/profile",
        },
      ];
    }

    if (userRole === "trainee") {
      return [
        {
          label: isRtl ? "لوحة التحكم" : "Dashboard",
          icon: LayoutDashboard,
          href: "/trainee",
          exact: true,
        },
        {
          label: isRtl ? "التمارين" : "Workouts",
          icon: Dumbbell,
          href: "/trainee/workouts",
        },
        {
          label: isRtl ? "فحوصات InBody" : "InBody Assessments",
          icon: Scale,
          href: "/trainee/nutrition/assessments",
        },
        {
          label: isRtl ? "الحسابات الغذائية" : "Calculations",
          icon: Calculator,
          href: "/trainee/nutrition/calculations",
        },
        {
          label: isRtl ? "الخطط الغذائية" : "Nutrition Plans",
          icon: Apple,
          href: "/trainee/nutrition/plans",
        },
        {
          label: isRtl ? "سجل الوجبات" : "Food Intake",
          icon: UtensilsCrossed,
          href: "/trainee/nutrition/intake",
        },
        {
          label: isRtl ? "دليل المدربين" : "Find a Coach",
          icon: Search,
          href: "/trainee/coaches",
        },
        {
          label: isRtl ? "مدربي الحالي" : "My Coach",
          icon: UserCheck,
          href: "/trainee/coach",
        },
        {
          label: isRtl ? "الشكاوى" : "Complaints",
          icon: FileWarning,
          href: "/trainee/complaints",
        },
        {
          label: isRtl ? "الملف الشخصي" : "Profile",
          icon: UserCircle,
          href: "/trainee/profile",
        },
      ];
    }

    if (userRole === "admin") {
      return [
        {
          label: isRtl ? "لوحة الإدارة" : "Dashboard",
          icon: LayoutDashboard,
          href: "/admin",
          exact: true,
        },
        {
          label: isRtl ? "إدارة المستخدمين" : "User Management",
          icon: Users,
          href: "/admin/users",
        },
        {
          label: isRtl ? "علاقات التدريب" : "Coach Relationships",
          icon: Link2,
          href: "/admin/relationships",
        },
        {
          label: isRtl ? "الشكاوى والنزاعات" : "Complaints & Grievances",
          icon: FileWarning,
          href: "/admin/complaints",
        },
      ];
    }

    return [
      {
        label: isRtl ? "الرئيسية" : "Home",
        icon: LayoutDashboard,
        href: "/",
        exact: true,
      },
    ];
  };

  const navItems = getNavItems();

  return (
    <aside
      className={`w-64 shrink-0 hidden lg:flex flex-col justify-between border-e border-[#343B46] bg-[#090B10] p-4 min-h-[calc(100vh-4rem)] transition-colors duration-200 ${className}`}
    >
      <div className="space-y-6">
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-semibold text-[#929BA8] uppercase tracking-wider text-start">
            {isRtl ? "القائمة الرئيسية" : "Main Navigation"}
          </p>
          <div className="mt-2 space-y-1">
            {navItems.map((item, idx) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));

              return (
                <Link
                  key={idx}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? "bg-[#222833] text-[#D6A85F] border border-[#D6A85F]/30 shadow-sm"
                      : "text-[#929BA8] hover:text-[#E5E9EF] hover:bg-[#171B23]"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-[#D6A85F]" : "text-[#929BA8]"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* User Session Box or Sign In Action */}
      <div className="space-y-3">
        {isAuthenticated && user ? (
          <div className="rounded-xl border border-[#343B46] bg-[#171B23] p-3 space-y-2 text-start">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#929BA8]">Active Session</span>
              <Badge variant="champagne" size="sm">
                {user.role}
              </Badge>
            </div>
            <div className="text-xs font-semibold text-[#E5E9EF] truncate">{user.fullName}</div>
            <button
              onClick={() => logout()}
              className="w-full mt-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-xs font-semibold text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isRtl ? "تسجيل الخروج" : "Sign Out"}</span>
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-[#343B46] bg-[#171B23] p-3 space-y-2 text-start">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E5E9EF]">
              <ShieldCheck className="w-4 h-4 text-[#D6A85F]" />
              <span>Session Security</span>
            </div>
            <p className="text-[11px] text-[#929BA8] leading-tight">
              HttpOnly cookies active. Zero JWT tokens in localStorage.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
