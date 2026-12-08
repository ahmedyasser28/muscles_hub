"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Save,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useLanguage } from "@/context/language-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { getCoachProfile, saveCoachProfile } from "@/lib/api/coach";
import { CoachProfile } from "@/types/coach";

export default function CoachProfilePage() {
  const router = useRouter();
  const { user, refreshSession, updateUser } = useAuth();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";

  const [isLoading, setIsLoading] = useState(true);
  const [, startTransition] = useTransition();

  const [profile, setProfile] = useState<CoachProfile | null>(null);
  const [title, setTitle] = useState("");
  const [bio, setBio] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [specialties, setSpecialties] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [syncFailed, setSyncFailed] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [syncMessage, setSyncMessage] = useState("");

  async function loadProfile() {
    try {
      const data = await getCoachProfile();
      setProfile(data);
      setTitle(data.professionalTitle || "");
      setBio(data.bio || "");
      setQualifications(data.qualifications || "");
      setSpecialties(data.specialties || "");
    } catch (err) {
      console.error("Failed to load coach profile:", err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    startTransition(() => {
      loadProfile();
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    if (!title.trim()) {
      setSaveError(isRtl ? "المسمى المهني مطلوب لتأكيد بيانات الاعتماد." : "Professional title is required to verify coach credentials.");
      return;
    }

    setIsSaving(true);
    setSaveError("");
    setSyncMessage("");
    setSaveSuccess(false);
    setSyncFailed(false);

    let updated: CoachProfile | null = null;
    try {
      updated = await saveCoachProfile(user.id, {
        professionalTitle: title.trim() || undefined,
        bio: bio.trim() || undefined,
        qualifications: qualifications.trim() || undefined,
        specialties: specialties.trim() || undefined,
      });

      setProfile(updated);
    } catch (err: unknown) {
      setIsSaving(false);
      const msg = err instanceof Error ? err.message : "Failed to update profile";
      setSaveError(msg);
      return;
    }

    // Backend persistence succeeded! Now synchronize session before enabling navigation
    setIsSaving(false);
    setIsSyncing(true);

    try {
      // 1. Immediately set client cookie with SameSite=Lax
      document.cookie = "mh_profile_complete=1; path=/; max-age=3600; SameSite=Lax";

      // 2. Refresh session via /api/auth/session (which calls /api/auth/profile-status and updates HttpOnly JWT)
      const refreshedUser = await refreshSession();

      if (!refreshedUser || !refreshedUser.isProfileComplete) {
        setSyncFailed(true);
        setSyncMessage(
          isRtl
            ? "تم حفظ الملف المهني بنجاح، ولكن تعذر تأكيد مزامنة الجلسة. يرجى الضغط على زر إعادة المزامنة لتفعيل لوحة تحكم المدرب."
            : "Coach credentials saved, but session synchronization could not be verified. Please click Retry to sync your session and unlock the coach dashboard."
        );
        return;
      }

      // 3. Update client-side Auth Context immediately with verified state
      updateUser?.({ isProfileComplete: true });

      // 4. Invalidate Next.js client router cache so /coach doesn't use old cached redirect
      router.refresh();
      setSaveSuccess(true);
      setSyncFailed(false);
    } catch {
      setSyncFailed(true);
      setSyncMessage(
        isRtl
          ? "تم حفظ الملف المهني، ولكن حدث خطأ أثناء مزامنة الجلسة. اضغط على زر إعادة المزامنة للمحاولة مرة أخرى."
          : "Coach profile saved, but an error occurred during session synchronization. Click Retry Synchronization to try again."
      );
    } finally {
      setIsSyncing(false);
    }
  }

  const handleRetrySync = async () => {
    setIsSyncing(true);
    setSyncMessage("");
    setSaveError("");
    try {
      document.cookie = "mh_profile_complete=1; path=/; max-age=3600; SameSite=Lax";
      const refreshedUser = await refreshSession();
      if (refreshedUser && refreshedUser.isProfileComplete) {
        updateUser?.({ isProfileComplete: true });
        router.refresh();
        setSyncFailed(false);
        setSaveSuccess(true);
      } else {
        setSyncFailed(true);
        setSyncMessage(
          isRtl
            ? "تعذر التحقق من اكتمال الملف المهني بعد. يرجى التأكد من ملء المسمى المهني والبيانات ثم إعادة المحاولة."
            : "Could not verify coach profile completion yet. Please ensure title is filled and try again."
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Synchronization failed";
      setSaveError(msg);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleGoToCoachDashboard = () => {
    setIsNavigating(true);
    try {
      router.push("/coach");
    } catch {}
    setTimeout(() => {
      if (typeof window !== "undefined" && window.location.pathname !== "/coach") {
        window.location.assign("/coach");
      }
    }, 250);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#343B46]">
            <div className="space-y-1 text-start">
              <div className="flex items-center gap-2">
                <Badge variant="champagne" size="sm">
                  {isRtl ? "الملف التعريفي" : "Professional Profile"}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {isRtl ? "بيانات الاعتماد" : "Verified Coach"}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
                {isRtl ? "الملف المهني للمدرب" : "Coach Credentials & Bio"}
              </h1>
              <p className="text-sm text-[#929BA8]">
                {isRtl
                  ? "تحديث المسمى المهني والشهادات المعتمدة والتخصصات التدريبية المتاحة للرياضيين."
                  : "Manage your professional title, credentials, biography, and coaching specialties."}
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p className="text-sm text-[#929BA8]">
                {isRtl ? "جاري تحميل الملف الشخصي..." : "Loading credentials..."}
              </p>
            </div>
          ) : (
            <div className="max-w-3xl space-y-6 text-start">
              {/* Account Identity Card */}
              <Card className="bg-[#171B23] border-[#343B46]">
                <CardHeader className="p-5 border-b border-[#343B46] flex flex-row items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#222833] border border-[#343B46] flex items-center justify-center font-black text-lg text-[#D6A85F]">
                    {user?.fullName?.slice(0, 2).toUpperCase() || "CH"}
                  </div>
                  <div>
                    <CardTitle className="text-lg font-bold text-[#E5E9EF]">
                      {user?.fullName}
                    </CardTitle>
                    <CardDescription className="text-xs text-[#929BA8] mt-0.5">
                      {user?.email} • ID: #{user?.id}
                      {profile?.updatedAtUtc && ` • Updated: ${new Date(profile.updatedAtUtc).toLocaleDateString()}`}
                    </CardDescription>
                  </div>
                </CardHeader>
              </Card>

              {/* Onboarding Alert for Incomplete Coach Profile */}
              {(!profile || !profile.professionalTitle) && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
                  <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-sm text-[#E5E9EF]">
                      {isRtl ? "إكمال الملف المهني للمدرب إلزامي" : "Mandatory Coach Profile Setup"}
                    </p>
                    <p>
                      {isRtl
                        ? "يرجى تحديد المسمى المهني ونبذة عنك والتخصصات التدريبية لتفعيل لوحة تحكم المدرب وإدارة الرياضيين."
                        : "Please provide your professional title, biography, and coaching specialties to unlock your coach dashboard and manage athletes."}
                    </p>
                  </div>
                </div>
              )}

              {/* Edit Credentials Form */}
              <Card className="bg-[#171B23] border-[#343B46]">
                <CardHeader className="p-5 border-b border-[#343B46]">
                  <CardTitle className="text-base font-bold text-[#E5E9EF] flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#D6A85F]" />
                    <span>{isRtl ? "المعلومات المهنية والشهادات" : "Professional Qualifications & Biography"}</span>
                  </CardTitle>
                </CardHeader>

                <CardContent className="p-5 space-y-4">
                  {saveSuccess && (
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{isRtl ? "تم حفظ وتأكيد الملف المهني بنجاح." : "Coach profile saved and synchronized successfully."}</span>
                      </div>
                      <Button
                        size="sm"
                        variant="primary"
                        className="text-xs shrink-0 font-bold tracking-wide"
                        onClick={handleGoToCoachDashboard}
                        isLoading={isNavigating}
                        rightIcon={isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                      >
                        {isRtl ? "الانتقال إلى لوحة تحكم المدرب" : "Go to Coach Dashboard"}
                      </Button>
                    </div>
                  )}

                  {syncFailed && (
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>{syncMessage}</span>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="text-xs shrink-0"
                        onClick={handleRetrySync}
                        isLoading={isSyncing}
                        leftIcon={<RefreshCw className="w-3.5 h-3.5 text-[#D6A85F]" />}
                      >
                        {isRtl ? "إعادة محاولة المزامنة" : "Retry Synchronization"}
                      </Button>
                    </div>
                  )}

                  {saveError && (
                    <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2 animate-in fade-in duration-200">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{saveError}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF] flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-[#D6A85F]" />
                        <span>{isRtl ? "المسمى المهني" : "Professional Title"}</span>
                      </label>
                      <Input
                        placeholder={isRtl ? "مثال: Senior Strength & Conditioning Specialist" : "e.g. Senior Strength & Conditioning Specialist"}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF] flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-[#D6A85F]" />
                        <span>{isRtl ? "النبذة التعريفية (Bio)" : "Biography & Coaching Philosophy"}</span>
                      </label>
                      <textarea
                        rows={3}
                        className="w-full rounded-xl border border-[#343B46] bg-[#090B10] px-3.5 py-2.5 text-sm text-[#E5E9EF] placeholder-[#929BA8] focus:border-[#D6A85F] focus:outline-none transition-colors"
                        placeholder={isRtl ? "اكتب نبذة عن مسيرتك وفلسفتك التدريبية..." : "Describe your coaching philosophy and background..."}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF] flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-[#D6A85F]" />
                        <span>{isRtl ? "الشهادات والاعتمادات" : "Certifications & Qualifications"}</span>
                      </label>
                      <textarea
                        rows={2}
                        className="w-full rounded-xl border border-[#343B46] bg-[#090B10] px-3.5 py-2.5 text-sm text-[#E5E9EF] placeholder-[#929BA8] focus:border-[#D6A85F] focus:outline-none transition-colors"
                        placeholder="e.g. CSCS, NASM-CPT, Precision Nutrition Level 1"
                        value={qualifications}
                        onChange={(e) => setQualifications(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "التخصصات التدريبية" : "Specialties"}
                      </label>
                      <Input
                        placeholder="e.g. Hypertrophy, Powerlifting, Fat Loss, Contest Prep"
                        value={specialties}
                        onChange={(e) => setSpecialties(e.target.value)}
                      />
                    </div>

                    <div className="flex justify-end pt-3 border-t border-[#343B46]">
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        disabled={isSaving || isSyncing}
                        isLoading={isSaving || isSyncing}
                        leftIcon={<Save className="w-4 h-4" />}
                      >
                        {isSyncing
                          ? isRtl
                            ? "جاري المزامنة..."
                            : "Synchronizing Session..."
                          : isRtl
                          ? "حفظ التعديلات"
                          : "Save Profile"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
