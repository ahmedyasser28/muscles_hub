"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, Calendar, Ruler, Globe, Clock, CheckCircle2, AlertCircle, Edit3, RefreshCw, ArrowRight, ArrowLeft } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { getMyProfile, createTraineeProfile, updateTraineeProfile } from "@/lib/api/trainee";
import { TraineeProfile } from "@/types/trainee";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export default function TraineeProfilePage() {
  const router = useRouter();
  const { direction } = useLanguage();
  const { user, refreshSession, updateUser } = useAuth();

  const [profile, setProfile] = useState<TraineeProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [syncFailed, setSyncFailed] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error" | "warning";
    text: string;
  } | null>(null);

  // Form Fields
  const [dateOfBirth, setDateOfBirth] = useState("2000-01-01");
  const [heightCm, setHeightCm] = useState("175");
  const [sexCategory, setSexCategory] = useState("Male");
  const [timeZoneId, setTimeZoneId] = useState("UTC");

  const refreshProfile = async () => {
    try {
      const data = await getMyProfile();
      setProfile(data);
      setDateOfBirth(data.dateOfBirth);
      setHeightCm(data.heightCm.toString());
      setSexCategory(data.sexCategory || "Male");
      setTimeZoneId(data.timeZoneId || "UTC");
      setIsEditing(false);
    } catch {
      setProfile(null);
      setIsEditing(true);
    }
  };

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const data = await getMyProfile();
        if (!active) return;
        setProfile(data);
        setDateOfBirth(data.dateOfBirth);
        setHeightCm(data.heightCm.toString());
        setSexCategory(data.sexCategory || "Male");
        setTimeZoneId(data.timeZoneId || "UTC");
        setIsEditing(false);
      } catch {
        if (!active) return;
        setProfile(null);
        setIsEditing(true);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setSyncFailed(false);

    const heightNum = parseFloat(heightCm);
    if (isNaN(heightNum) || heightNum < 1 || heightNum > 300) {
      setStatusMessage({
        type: "error",
        text: direction === "rtl" ? "يرجى إدخال طول صحيح بين 1 و 300 سم" : "Please enter a valid height between 1 and 300 cm.",
      });
      return;
    }

    if (!dateOfBirth) {
      setStatusMessage({
        type: "error",
        text: direction === "rtl" ? "تاريخ الميلاد مطلوب" : "Date of birth is required.",
      });
      return;
    }

    setIsSaving(true);
    let savedProfile: TraineeProfile | null = null;
    try {
      if (profile && user) {
        // Update existing profile
        savedProfile = await updateTraineeProfile(user.id, {
          dateOfBirth,
          heightCm: heightNum,
          sexCategory,
          timeZoneId,
        });
      } else {
        // Create new profile
        savedProfile = await createTraineeProfile({
          dateOfBirth,
          heightCm: heightNum,
          sexCategory,
          timeZoneId,
        });
      }
      setProfile(savedProfile);
    } catch (err: unknown) {
      setIsSaving(false);
      const msg = err instanceof Error ? err.message : "Failed to save profile";
      setStatusMessage({ type: "error", text: msg });
      return;
    }

    // Backend persistence succeeded! Now synchronize session and profile status
    setIsSaving(false);
    setIsSyncing(true);

    try {
      // 1. Immediately set client cookie with SameSite=Lax
      document.cookie = "mh_profile_complete=1; path=/; max-age=3600; SameSite=Lax";

      // 2. Refresh session via /api/auth/session (which calls /api/auth/profile-status and updates HttpOnly JWT)
      const refreshedUser = await refreshSession();

      if (!refreshedUser || !refreshedUser.isProfileComplete) {
        setSyncFailed(true);
        setStatusMessage({
          type: "warning",
          text: direction === "rtl"
            ? "تم حفظ البيانات البدنية بنجاح، ولكن تعذر تأكيد مزامنة الجلسة. يرجى الضغط على زر إعادة المزامنة لتفعيل لوحة التحكم."
            : "Physical profile saved successfully, but session sync could not be verified. Please click Retry to sync your session and unlock the dashboard.",
        });
        return;
      }

      // 3. Update client-side Auth Context immediately with verified state
      updateUser?.({ isProfileComplete: true });

      // 4. Invalidate Next.js client router cache so /trainee doesn't use old cached redirect
      router.refresh();
      await refreshProfile();
      setIsEditing(false);
      setSyncFailed(false);

      setStatusMessage({
        type: "success",
        text: direction === "rtl" ? "تم حفظ وتأكيد الملف البدني بنجاح." : "Profile saved and synchronized successfully.",
      });
    } catch {
      setSyncFailed(true);
      setStatusMessage({
        type: "warning",
        text: direction === "rtl"
          ? "تم حفظ البيانات البدنية، ولكن حدث خطأ أثناء مزامنة الجلسة. اضغط على زر إعادة المزامنة للمحاولة مرة أخرى."
          : "Profile saved, but an error occurred during session synchronization. Click Retry Synchronization to try again.",
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRetrySync = async () => {
    setIsSyncing(true);
    setStatusMessage(null);
    try {
      document.cookie = "mh_profile_complete=1; path=/; max-age=3600; SameSite=Lax";
      const refreshedUser = await refreshSession();
      if (refreshedUser && refreshedUser.isProfileComplete) {
        updateUser?.({ isProfileComplete: true });
        router.refresh();
        setSyncFailed(false);
        setIsEditing(false);
        setStatusMessage({
          type: "success",
          text: direction === "rtl" ? "تمت مزامنة الجلسة وتأكيد الملف البدني بنجاح." : "Session synchronized and profile verified successfully.",
        });
      } else {
        setSyncFailed(true);
        setStatusMessage({
          type: "warning",
          text: direction === "rtl"
            ? "تعذر التحقق من اكتمال الملف بعد. يرجى التأكد من حفظ البيانات ثم إعادة المحاولة."
            : "Could not verify profile completion yet. Please ensure data is saved and try again.",
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Synchronization failed";
      setStatusMessage({ type: "error", text: msg });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleGoToDashboard = () => {
    setIsNavigating(true);
    try {
      router.push("/trainee");
    } catch {}
    setTimeout(() => {
      if (typeof window !== "undefined" && window.location.pathname !== "/trainee") {
        window.location.assign("/trainee");
      }
    }, 250);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <Spinner size="lg" className="text-[#D6A85F]" />
        <p className="text-xs text-[#929BA8]">
          {direction === "rtl" ? "جاري تحميل بيانات الملف الشخصي..." : "Loading athlete profile..."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-start max-w-3xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#E5E9EF] tracking-tight flex items-center gap-2">
            <User className="w-6 h-6 text-[#D6A85F]" />
            <span>{direction === "rtl" ? "الملف الشخصي للمتدرب" : "Trainee Physical Profile"}</span>
          </h1>
          <p className="text-xs text-[#929BA8] mt-1">
            {direction === "rtl"
              ? "بيانات المقاييس الجسدية الأساسية المستخدمة في الحسابات الغذائية وتقييم التدريب."
              : "Biometric and physical baseline used for BMR calculations and program design."}
          </p>
        </div>

        {profile && !isEditing && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsEditing(true)}
            leftIcon={<Edit3 className="w-3.5 h-3.5 text-[#D6A85F]" />}
          >
            {direction === "rtl" ? "تعديل البيانات" : "Edit Profile"}
          </Button>
        )}
      </div>

      {/* Onboarding Alert for Incomplete Profile */}
      {!profile && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-sm text-[#E5E9EF]">
              {direction === "rtl" ? "إكمال الملف البدني إلزامي" : "Mandatory Profile Completion"}
            </p>
            <p>
              {direction === "rtl"
                ? "يرجى استكمال وإدخال بياناتك البدنية (تاريخ الميلاد والطول) للوصول إلى لوحة تحكم المتدرب والتمارين والمدربين."
                : "Please complete and save your biometric profile (Date of Birth and Height) to unlock your trainee dashboard, workouts, and coaching features."}
            </p>
          </div>
        </div>
      )}

      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in duration-200 ${
            statusMessage.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : statusMessage.type === "warning"
              ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className={`w-4 h-4 shrink-0 ${statusMessage.type === "warning" ? "text-amber-400" : "text-red-400"}`} />
            )}
            <span>{statusMessage.text}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {syncFailed && (
              <Button
                size="sm"
                variant="secondary"
                className="text-xs shrink-0"
                onClick={handleRetrySync}
                isLoading={isSyncing}
                leftIcon={<RefreshCw className="w-3.5 h-3.5 text-[#D6A85F]" />}
              >
                {direction === "rtl" ? "إعادة محاولة المزامنة" : "Retry Synchronization"}
              </Button>
            )}

            {statusMessage.type === "success" && (
              <Button
                size="sm"
                variant="primary"
                className="text-xs shrink-0 font-bold tracking-wide"
                onClick={handleGoToDashboard}
                isLoading={isNavigating}
                rightIcon={direction === "rtl" ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
              >
                {direction === "rtl" ? "الانتقال إلى لوحة التحكم" : "Go to Dashboard"}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Profile Form (Edit or Create Mode) */}
      {isEditing ? (
        <Card className="border-[#343B46] bg-[#171B23]">
          <CardHeader>
            <CardTitle className="text-base text-[#E5E9EF]">
              {profile
                ? direction === "rtl"
                  ? "تعديل البيانات الجسدية"
                  : "Update Physical Metrics"
                : direction === "rtl"
                ? "إنشاء الملف الجسدي الأولي"
                : "Create Initial Physical Profile"}
            </CardTitle>
            <CardDescription className="text-xs text-[#929BA8]">
              {direction === "rtl"
                ? "يرجى إدخال المقاييس بدقة لدعم دقة الحسابات الغذائية وتوصيات التدريب."
                : "Exact measurements ensure accurate energy expenditure calculations."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Input
                    label={direction === "rtl" ? "تاريخ الميلاد" : "Date of Birth"}
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    leftIcon={<Calendar className="w-4 h-4" />}
                    disabled={isSaving}
                  />
                </div>

                <div>
                  <Input
                    label={direction === "rtl" ? "الطول (سم)" : "Height (cm)"}
                    type="number"
                    step="0.1"
                    min="1"
                    max="300"
                    required
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    leftIcon={<Ruler className="w-4 h-4" />}
                    disabled={isSaving}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#AEB7C2] mb-1.5">
                    {direction === "rtl" ? "الجنس / الفئة" : "Sex Category"}
                  </label>
                  <select
                    value={sexCategory}
                    onChange={(e) => setSexCategory(e.target.value)}
                    disabled={isSaving}
                    className="w-full rounded-lg bg-[#090B10] border border-[#343B46] text-[#E5E9EF] text-sm py-2 px-3 focus:outline-none focus:border-[#D6A85F]"
                  >
                    <option value="Male">{direction === "rtl" ? "ذكر (Male)" : "Male"}</option>
                    <option value="Female">{direction === "rtl" ? "أنثى (Female)" : "Female"}</option>
                    <option value="Other">{direction === "rtl" ? "أخرى (Other)" : "Other"}</option>
                  </select>
                </div>

                <div>
                  <Input
                    label={direction === "rtl" ? "المنطقة الزمنية" : "Time Zone ID"}
                    type="text"
                    value={timeZoneId}
                    onChange={(e) => setTimeZoneId(e.target.value)}
                    leftIcon={<Globe className="w-4 h-4" />}
                    disabled={isSaving}
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#343B46]/70">
                {profile && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditing(false)}
                    disabled={isSaving || isSyncing}
                  >
                    {direction === "rtl" ? "إلغاء" : "Cancel"}
                  </Button>
                )}
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSaving || isSyncing}
                  disabled={isSaving || isSyncing}
                  leftIcon={<CheckCircle2 className="w-4 h-4" />}
                >
                  {isSyncing
                    ? direction === "rtl"
                      ? "جاري المزامنة..."
                      : "Synchronizing Session..."
                    : direction === "rtl"
                    ? "حفظ الملف الشخصي"
                    : "Save Profile"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : profile ? (
        /* Read-Only Profile View */
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="border-[#343B46] bg-[#171B23]">
            <CardHeader className="pb-3">
              <span className="text-xs text-[#929BA8] uppercase font-semibold">
                {direction === "rtl" ? "الطول المسجل" : "Recorded Height"}
              </span>
              <div className="text-3xl font-black text-[#E5E9EF] mt-1">
                {profile.heightCm} <span className="text-xs font-normal text-[#929BA8]">cm</span>
              </div>
            </CardHeader>
            <CardContent className="text-xs text-[#AEB7C2] flex items-center gap-2">
              <Ruler className="w-4 h-4 text-[#D6A85F]" />
              <span>{direction === "rtl" ? "أساسي لحساب الـ BMI ومعدل الأيض" : "Used for BMI and body surface area calculations"}</span>
            </CardContent>
          </Card>

          <Card className="border-[#343B46] bg-[#171B23]">
            <CardHeader className="pb-3">
              <span className="text-xs text-[#929BA8] uppercase font-semibold">
                {direction === "rtl" ? "تاريخ الميلاد" : "Date of Birth"}
              </span>
              <div className="text-2xl font-black text-[#E5E9EF] mt-1 font-mono">
                {profile.dateOfBirth}
              </div>
            </CardHeader>
            <CardContent className="text-xs text-[#AEB7C2] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#D6A85F]" />
              <span>{direction === "rtl" ? "الفئة العمرية المعتمدة" : "Standard age bracket estimation"}</span>
            </CardContent>
          </Card>

          <Card className="border-[#343B46] bg-[#171B23]">
            <CardHeader className="pb-3">
              <span className="text-xs text-[#929BA8] uppercase font-semibold">
                {direction === "rtl" ? "الفئة الجنسية" : "Sex Category"}
              </span>
              <div className="text-xl font-bold text-[#E5E9EF] mt-1">
                {profile.sexCategory || "Not specified"}
              </div>
            </CardHeader>
            <CardContent className="text-xs text-[#AEB7C2] flex items-center gap-2">
              <User className="w-4 h-4 text-[#D6A85F]" />
              <span>{direction === "rtl" ? "معادلات الطاقة والأيض الهرموني" : "Caloric expenditure multiplier baseline"}</span>
            </CardContent>
          </Card>

          <Card className="border-[#343B46] bg-[#171B23]">
            <CardHeader className="pb-3">
              <span className="text-xs text-[#929BA8] uppercase font-semibold">
                {direction === "rtl" ? "المنطقة الزمنية والتسجيل" : "Time Zone & Records"}
              </span>
              <div className="text-sm font-semibold text-[#E5E9EF] mt-1 font-mono">
                {profile.timeZoneId || "UTC"}
              </div>
            </CardHeader>
            <CardContent className="text-xs text-[#929BA8] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#AEB7C2]" />
              <span>Updated: {new Date(profile.updatedAtUtc).toLocaleDateString()}</span>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
