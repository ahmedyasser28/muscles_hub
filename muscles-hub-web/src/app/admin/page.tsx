"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Users,
  UserCheck,
  Dumbbell,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useLanguage } from "@/context/language-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getAdminTrainees, getAdminCoaches, promoteTraineeToCoach } from "@/lib/api/admin";
import { AdminUser } from "@/types/admin";

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const Chevron = isRtl ? ArrowLeft : ArrowRight;

  const [isLoading, setIsLoading] = useState(true);
  const [trainees, setTrainees] = useState<AdminUser[]>([]);
  const [coaches, setCoaches] = useState<AdminUser[]>([]);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [promotingId, setPromotingId] = useState<number | null>(null);

  const [, startTransition] = useTransition();

  const loadData = async () => {
    try {
      const [tRes, cRes] = await Promise.all([
        getAdminTrainees(),
        getAdminCoaches(),
      ]);
      setTrainees(tRes);
      setCoaches(cRes);
    } catch (err: unknown) {
      console.error("Failed to load admin dashboard data:", err);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load administrative data.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    startTransition(() => {
      loadData();
    });
  }, []);

  const handlePromote = async (trainee: AdminUser) => {
    if (!confirm(isRtl ? `هل أنت متأكد من ترقية ${trainee.fullName} إلى رتبة مدرب؟` : `Are you sure you want to promote ${trainee.fullName} to Coach?`)) return;

    setPromotingId(trainee.id);
    setFeedback(null);

    try {
      await promoteTraineeToCoach(trainee.id);
      setFeedback({
        type: "success",
        text: isRtl
          ? `تمت ترقية ${trainee.fullName} إلى مدرب بنجاح.`
          : `Successfully promoted ${trainee.fullName} to Coach.`,
      });
      await loadData();
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to promote user to Coach.",
      });
    } finally {
      setPromotingId(null);
    }
  };

  const totalUsers = trainees.length + coaches.length;

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
          {/* Header Banner */}
          <div className="rounded-2xl border border-[#343B46] bg-[#171B23] p-6 sm:p-8 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-start">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge variant="champagne" size="sm" dot>
                  {isRtl ? "بوابة الإدارة المركزية" : "Admin Portal"}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {isRtl ? "صلاحيات المدير" : "Role: Administrator"}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
                {isRtl ? "إدارة نظام Muscles Hub" : "Platform Administration"}
              </h1>
              <p className="text-sm text-[#929BA8]">
                {isRtl
                  ? `تم تسجيل الدخول بصلاحيات الإدارة: ${user?.fullName || "Admin"} (${user?.email})`
                  : `Authenticated as system administrator: ${user?.fullName || "Admin"} (${user?.email})`}
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setIsLoading(true);
                  loadData();
                }}
                disabled={isLoading}
                leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />}
              >
                {isRtl ? "تحديث البيانات" : "Refresh"}
              </Button>
              <Link href="/admin/users">
                <Button variant="primary" size="sm" leftIcon={<Users className="w-4 h-4" />}>
                  {isRtl ? "إدارة المستخدمين" : "Manage Users"}
                </Button>
              </Link>
            </div>
          </div>

          {/* Feedback Notice */}
          {feedback && (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-xs animate-in fade-in duration-200 ${
                feedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-red-500/10 border-red-500/30 text-red-400"
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
              <button onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
                ✕
              </button>
            </div>
          )}

          {/* Platform Statistics (Real API supported numbers only) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="bg-[#171B23] border-[#343B46]">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-xs text-[#929BA8] flex items-center justify-between">
                  <span>{isRtl ? "إجمالي المستخدمين المسجلين" : "Total Platform Users"}</span>
                  <Users className="w-4 h-4 text-[#D6A85F]" />
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-black text-[#E5E9EF]">
                  {isLoading ? "..." : totalUsers}
                </div>
                <p className="text-[11px] text-[#929BA8] mt-1">
                  {isRtl ? "الرياضيون والمدربون المعتمدون" : "Trainees & Coaches via Identity API"}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#171B23] border-[#343B46]">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-xs text-[#929BA8] flex items-center justify-between">
                  <span>{isRtl ? "الرياضيون (المتدربون)" : "Registered Trainees"}</span>
                  <Dumbbell className="w-4 h-4 text-emerald-400" />
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-black text-emerald-400">
                  {isLoading ? "..." : trainees.length}
                </div>
                <p className="text-[11px] text-[#929BA8] mt-1">
                  {isRtl ? "مؤهلون للترقية إلى مدربين" : "Eligible for Coach promotion"}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#171B23] border-[#343B46]">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-xs text-[#929BA8] flex items-center justify-between">
                  <span>{isRtl ? "المدربون المعتمدون" : "Certified Coaches"}</span>
                  <UserCheck className="w-4 h-4 text-[#D6A85F]" />
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-black text-[#D6A85F]">
                  {isLoading ? "..." : coaches.length}
                </div>
                <p className="text-[11px] text-[#929BA8] mt-1">
                  {isRtl ? "يمتلكون صلاحية تخطيط التدريب والتغذية" : "Authorized for plans & InBody scans"}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Administrative Modules & Policy Boundaries */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Quick Trainee Promotion Action Card */}
            <Card className="bg-[#171B23] border-[#343B46] flex flex-col justify-between">
              <CardHeader className="p-5 border-b border-[#343B46] text-start">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base text-[#E5E9EF] flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#D6A85F]" />
                    <span>{isRtl ? "أحدث المتدربين المسجلين" : "Recent Trainees"}</span>
                  </CardTitle>
                  <Link href="/admin/users">
                    <span className="text-xs text-[#D6A85F] hover:underline flex items-center gap-1">
                      {isRtl ? "عرض الكل" : "View All"}
                      <Chevron className="w-3 h-3" />
                    </span>
                  </Link>
                </div>
                <CardDescription className="text-xs text-[#929BA8]">
                  {isRtl
                    ? "ترقية الرياضيين المتميزين مباشرة إلى رتبة مدرب معتمد"
                    : "Promote eligible trainees directly to certified coach status"}
                </CardDescription>
              </CardHeader>

              <CardContent className="p-5 space-y-3">
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Spinner size="md" className="text-[#D6A85F]" />
                  </div>
                ) : trainees.length === 0 ? (
                  <p className="text-xs text-[#929BA8] text-center py-6">
                    {isRtl ? "لا يوجد رياضيون مسجلون حالياً." : "No trainees registered yet."}
                  </p>
                ) : (
                  trainees.slice(0, 4).map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#222833]/60 border border-[#343B46] hover:border-[#D6A85F]/40 transition-colors"
                    >
                      <div className="text-start">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold text-[#E5E9EF]">{t.fullName}</h4>
                          <span className="text-[10px] text-[#929BA8]">#{t.id}</span>
                        </div>
                        <p className="text-[11px] text-[#929BA8]">{t.email}</p>
                      </div>

                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handlePromote(t)}
                        disabled={promotingId === t.id}
                        isLoading={promotingId === t.id}
                        className="text-xs py-1 px-3"
                      >
                        {isRtl ? "ترقية لمدرب" : "Promote to Coach"}
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Security & Role Policy Overview Card */}
            <Card className="bg-[#171B23] border-[#343B46] flex flex-col justify-between">
              <CardHeader className="p-5 border-b border-[#343B46] text-start">
                <CardTitle className="text-base text-[#E5E9EF] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#D6A85F]" />
                  <span>{isRtl ? "حدود الصلاحيات والأمان" : "Security & Role Boundaries"}</span>
                </CardTitle>
                <CardDescription className="text-xs text-[#929BA8]">
                  {isRtl
                    ? "معايير الفصل بين الصلاحيات المنفذة في خادم .NET 10"
                    : "Enforced access control policies in .NET 10 backend"}
                </CardDescription>
              </CardHeader>

              <CardContent className="p-5 space-y-4 text-start text-xs">
                <div className="p-3 rounded-xl bg-[#222833]/50 border border-[#343B46] space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-[#E5E9EF]">
                    <Lock className="w-3.5 h-3.5 text-[#D6A85F]" />
                    <span>{isRtl ? "صلاحيات الإدارة (Admin)" : "Administrator Boundary"}</span>
                  </div>
                  <p className="text-[11px] text-[#929BA8] leading-relaxed">
                    {isRtl
                      ? "إدارة المستخدمين والترقية إلى مدربين. بيانات التغذية والقياسات الحساسة للقراءة فقط (Read-Only) لمنع تضارب المصالح الإدارية."
                      : "User management and coach promotion. Nutrition-sensitive biometrics remain read-only for admin roles to prevent administrative tampering."}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#222833]/50 border border-[#343B46] space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-[#E5E9EF]">
                    <UserCheck className="w-3.5 h-3.5 text-[#D6A85F]" />
                    <span>{isRtl ? "صلاحيات المدرب (Coach)" : "Coach Relationship Boundary"}</span>
                  </div>
                  <p className="text-[11px] text-[#929BA8] leading-relaxed">
                    {isRtl
                      ? "الوصول محصور حصرياً بالرياضيين المرتبطين بخطة تدريبية (CoachingPlan). الوصول لرياضي غير مسند يُرفض بـ HTTP 404."
                      : "Access strictly restricted to athletes linked via a CoachingPlan relationship. Attempting to touch unassigned athletes yields HTTP 404."}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#222833]/50 border border-[#343B46] space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-[#E5E9EF]">
                    <Dumbbell className="w-3.5 h-3.5 text-[#D6A85F]" />
                    <span>{isRtl ? "صلاحيات الرياضي (Trainee)" : "Trainee Self-Service Boundary"}</span>
                  </div>
                  <p className="text-[11px] text-[#929BA8] leading-relaxed">
                    {isRtl
                      ? "تسجيل جلسات التمارين واستهلاك الطعام الشخصي. الفحوصات والحسابات الغذائية للقراءة فقط وفق توجيهات المدرب المعتمد."
                      : "Executing workouts and logging food intake. Assessments and calculations remain read-only under coach direction."}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
