"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  User,
  Dumbbell,
  History,
  Activity,
  Calculator,
  Utensils,
  Apple,
  Menu,
  X,
  LogOut,
  ChevronRight,
  ChevronLeft,
  Users,
  UserCheck,
  FileWarning,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Navbar } from "@/components/layout/navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function TraineeLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { direction } = useLanguage();
  const { user, logout } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navItems = [
    {
      group: direction === "rtl" ? "نظرة عامة" : "Overview",
      items: [
        {
          label: direction === "rtl" ? "لوحة التحكم" : "Dashboard",
          href: "/trainee",
          icon: LayoutDashboard,
          exact: true,
        },
        {
          label: direction === "rtl" ? "الملف الشخصي" : "My Profile",
          href: "/trainee/profile",
          icon: User,
        },
      ],
    },
    {
      group: direction === "rtl" ? "التدريب الرياضي" : "Workouts",
      items: [
        {
          label: direction === "rtl" ? "الخطط التدريبية" : "Assigned Plans",
          href: "/trainee/workouts",
          icon: Dumbbell,
          exact: true,
        },
        {
          label: direction === "rtl" ? "سجل الجلسات" : "Session History",
          href: "/trainee/workouts/history",
          icon: History,
        },
      ],
    },
    {
      group: direction === "rtl" ? "التدريب والمدرب" : "Coaching",
      items: [
        {
          label: direction === "rtl" ? "دليل المدربين" : "Find Coach",
          href: "/trainee/coaches",
          icon: Users,
        },
        {
          label: direction === "rtl" ? "مدربي المشرف" : "My Coach",
          href: "/trainee/coach",
          icon: UserCheck,
        },
      ],
    },
    {
      group: direction === "rtl" ? "إدارة التغذية" : "Nutrition",
      items: [
        {
          label: direction === "rtl" ? "فحوصات InBody" : "InBody Assessments",
          href: "/trainee/nutrition/assessments",
          icon: Activity,
        },
        {
          label: direction === "rtl" ? "حاسبة السعرات والماكروز" : "Nutrition Calculations",
          href: "/trainee/nutrition/calculations",
          icon: Calculator,
        },
        {
          label: direction === "rtl" ? "الخطط الغذائية" : "Nutrition Plans",
          href: "/trainee/nutrition/plans",
          icon: Utensils,
        },
        {
          label: direction === "rtl" ? "سجل الوجبات الفعلية" : "Daily Food Intake",
          href: "/trainee/nutrition/intake",
          icon: Apple,
        },
      ],
    },
    {
      group: direction === "rtl" ? "الدعم والشكاوى" : "Support",
      items: [
        {
          label: direction === "rtl" ? "الشكاوى والنزاعات" : "Complaints",
          href: "/trainee/complaints",
          icon: FileWarning,
        },
      ],
    },
  ];

  const isLinkActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  const renderNavContent = () => (
    <div className="flex flex-col justify-between h-full p-4 space-y-6">
      <div className="space-y-6">
        {/* User Card */}
        <div className="p-3.5 rounded-xl bg-[#171B23] border border-[#343B46] text-start">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-semibold text-[#929BA8] uppercase tracking-wider">
              {direction === "rtl" ? "الرياضي" : "Athlete Portal"}
            </span>
            <Badge variant="champagne" size="sm" dot>
              {user?.role || "Trainee"}
            </Badge>
          </div>
          <div className="text-sm font-bold text-[#E5E9EF] truncate">
            {user?.fullName || "Trainee User"}
          </div>
          <div className="text-xs text-[#929BA8] truncate">{user?.email}</div>
        </div>

        {/* Navigation Categories */}
        <nav className="space-y-5">
          {navItems.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1.5 text-start">
              <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#929BA8]">
                {group.group}
              </span>
              <div className="space-y-1">
                {group.items.map((item, iIdx) => {
                  const Icon = item.icon;
                  const active = isLinkActive(item.href, item.exact);
                  const Arrow = direction === "rtl" ? ChevronLeft : ChevronRight;
                  return (
                    <Link
                      key={iIdx}
                      href={item.href}
                      onClick={() => setMobileNavOpen(false)}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 ${
                        active
                          ? "bg-[#222833] text-[#D6A85F] border border-[#D6A85F]/30 shadow-sm"
                          : "text-[#929BA8] hover:text-[#E5E9EF] hover:bg-[#171B23]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${active ? "text-[#D6A85F]" : "text-[#AEB7C2]"}`} />
                        <span>{item.label}</span>
                      </div>
                      {active && <Arrow className="w-3.5 h-3.5 text-[#D6A85F]" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Logout Action */}
      <div className="pt-4 border-t border-[#343B46]">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => logout()}
          className="w-full justify-center text-red-400 hover:text-red-300 hover:bg-red-500/10 border-red-500/20"
          leftIcon={<LogOut className="w-4 h-4" />}
        >
          {direction === "rtl" ? "تسجيل الخروج" : "Sign Out"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />

      {/* Mobile Subheader Bar with Menu Toggle */}
      <div className="lg:hidden border-b border-[#343B46] bg-[#171B23] px-4 py-2.5 flex items-center justify-between">
        <button
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          className="flex items-center gap-2 text-xs font-semibold text-[#E5E9EF] p-1.5 rounded-lg bg-[#222833] border border-[#343B46]"
        >
          {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          <span>{direction === "rtl" ? "قائمة المتدرب" : "Trainee Menu"}</span>
        </button>
        <span className="text-xs text-[#929BA8]">{user?.fullName}</span>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-72 h-full bg-[#090B10] border-e border-[#343B46]"
            onClick={(e) => e.stopPropagation()}
          >
            {renderNavContent()}
          </div>
        </div>
      )}

      {/* Main Trainee Shell */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <aside className="w-64 shrink-0 hidden lg:block border-e border-[#343B46] bg-[#090B10] min-h-[calc(100vh-4rem)]">
          {renderNavContent()}
        </aside>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
