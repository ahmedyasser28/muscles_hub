"use client";

import React, { useState, useEffect } from "react";
import {
  Activity,
  Calendar,
  AlertTriangle,
  Scale,
  Flame,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { getInBodyAssessments } from "@/lib/api/trainee";
import { InBodyAssessment } from "@/types/trainee";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";

export default function InBodyAssessmentsPage() {
  const { direction } = useLanguage();
  const { user } = useAuth();

  const [assessments, setAssessments] = useState<InBodyAssessment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isStale, setIsStale] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user) {
      return;
    }

    (async () => {
      try {
        const data = await getInBodyAssessments(user.id);
        if (!active) return;
        const sorted = (data || []).sort(
          (a, b) => new Date(b.measuredAtUtc).getTime() - new Date(a.measuredAtUtc).getTime()
        );
        setAssessments(sorted);
        if (sorted.length > 0) {
          const stale = (Date.now() - new Date(sorted[0].measuredAtUtc).getTime()) / (1000 * 60 * 60 * 24) > 60;
          setIsStale(stale);
        } else {
          setIsStale(false);
        }
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load InBody assessments";
        setFeedback({ type: "error", text: msg });
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#343B46]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="champagne" size="sm">
              {direction === "rtl" ? "القياسات الحيوية المعتمدة" : "Biometrics & Body Composition"}
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold text-[#E5E9EF]">
            {direction === "rtl" ? "فحوصات InBody" : "InBody Assessments"}
          </h1>
          <p className="text-xs sm:text-sm text-[#929BA8] mt-0.5">
            {direction === "rtl"
              ? "سجل الفحوصات الطبية وتكوين الجسم المسجلة من قِبل مدربك الشخصي."
              : "Diagnostic body composition logs and metrics recorded by your personal coach."}
          </p>
        </div>
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : "bg-red-500/10 border-red-500/30 text-red-400"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Stale Warning Banner (> 60 days) */}
      {isStale && (
        <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
          <div className="space-y-1 text-xs">
            <span className="font-bold text-amber-300 block">
              {direction === "rtl"
                ? "تنبيه: آخر فحص مسجل مضى عليه أكثر من 60 يوماً"
                : "Notice: Your latest InBody scan is older than 60 days"}
            </span>
            <p className="text-[#AEB7C2]">
              {direction === "rtl"
                ? "لضمان دقة خطة التغذية وحسابات السعرات اليومية، يُرجى حجز جلسة فحص InBody جديدة مع مدربك لتحديث بياناتك."
                : "For accurate caloric equations and macro allocations, a current InBody diagnostic within 60 days is recommended. Please arrange a fresh scan with your coach."}
            </p>
          </div>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Spinner size="lg" />
          <p className="text-xs text-[#929BA8]">
            {direction === "rtl" ? "جاري تحميل سجل الفحوصات..." : "Loading assessment logs..."}
          </p>
        </div>
      ) : assessments.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl border border-dashed border-[#343B46] bg-[#171B23]/40 space-y-3">
          <Activity className="w-10 h-10 text-[#929BA8] mx-auto opacity-40" />
          <h3 className="text-sm font-bold text-[#E5E9EF]">
            {direction === "rtl" ? "لا توجد فحوصات InBody مسجلة حتى الآن" : "No InBody scans recorded yet"}
          </h3>
          <p className="text-xs text-[#929BA8] max-w-md mx-auto leading-relaxed">
            {direction === "rtl"
              ? "سيقوم مدربك بإجراء وتسجيل فحوصات InBody الخاصة بك أثناء جلسات التقييم لقياس نسب الدهون والعضل وتحديد احتياجاتك الغذائية بدقة."
              : "Your coach will perform and record your InBody diagnostic scans during assessment sessions to track body composition and establish your caloric requirements."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {assessments.map((scan, index) => {
            const isLatest = index === 0;

            return (
              <div
                key={scan.id}
                className={`p-5 rounded-xl border bg-[#171B23] space-y-4 transition-all duration-200 ${
                  isLatest
                    ? "border-[#D6A85F]/50 shadow-lg shadow-[#D6A85F]/5"
                    : "border-[#343B46] hover:border-[#AEB7C2]/40"
                }`}
              >
                {/* Header row */}
                <div className="flex items-center justify-between pb-3 border-b border-[#343B46]">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#D6A85F]" />
                    <span className="text-xs font-bold text-[#E5E9EF]">
                      {new Date(scan.measuredAtUtc).toLocaleDateString(
                        direction === "rtl" ? "ar-EG" : "en-US",
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        }
                      )}
                    </span>
                  </div>
                  {isLatest && (
                    <Badge variant="champagne" size="sm">
                      {direction === "rtl" ? "أحدث فحص" : "Latest Scan"}
                    </Badge>
                  )}
                </div>

                {/* Primary Weight Banner */}
                <div className="p-3.5 rounded-lg bg-[#090B10] border border-[#343B46] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-[#D6A85F]" />
                    <span className="text-xs text-[#929BA8]">
                      {direction === "rtl" ? "الوزن الكلي" : "Total Weight"}
                    </span>
                  </div>
                  <span className="text-lg font-black text-[#E5E9EF]">
                    {scan.weightKg} <span className="text-xs font-normal text-[#929BA8]">kg</span>
                  </span>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-[#222833]/50 border border-[#343B46]/60">
                    <span className="text-[10px] text-[#929BA8] block">
                      {direction === "rtl" ? "نسبة الدهون" : "Body Fat %"}
                    </span>
                    <span className="text-sm font-bold text-[#E5E9EF] mt-0.5 block">
                      {scan.bodyFatPercentage != null ? `${scan.bodyFatPercentage}%` : "—"}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#222833]/50 border border-[#343B46]/60">
                    <span className="text-[10px] text-[#929BA8] block">
                      {direction === "rtl" ? "الكتلة العضلية" : "Muscle Mass"}
                    </span>
                    <span className="text-sm font-bold text-[#E5E9EF] mt-0.5 block">
                      {scan.skeletalMuscleMassKg != null ? `${scan.skeletalMuscleMassKg} kg` : "—"}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#222833]/50 border border-[#343B46]/60">
                    <span className="text-[10px] text-[#929BA8] block">
                      {direction === "rtl" ? "مؤشر الكتلة BMI" : "BMI"}
                    </span>
                    <span className="text-sm font-bold text-[#E5E9EF] mt-0.5 block">
                      {scan.bmi != null ? scan.bmi : "—"}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#222833]/50 border border-[#343B46]/60">
                    <span className="text-[10px] text-[#929BA8] block">
                      {direction === "rtl" ? "معدل الأيض BMR" : "Reported BMR"}
                    </span>
                    <span className="text-sm font-bold text-[#E5E9EF] mt-0.5 block flex items-center gap-1">
                      <Flame className="w-3 h-3 text-[#D6A85F]" />
                      {scan.deviceReportedBmrKcal != null ? `${scan.deviceReportedBmrKcal}` : "—"}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#222833]/50 border border-[#343B46]/60">
                    <span className="text-[10px] text-[#929BA8] block">
                      {direction === "rtl" ? "الدهون الحشوية" : "Visceral Fat"}
                    </span>
                    <span className="text-sm font-bold text-[#E5E9EF] mt-0.5 block">
                      {scan.visceralFatScore != null ? `Level ${scan.visceralFatScore}` : "—"}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#222833]/50 border border-[#343B46]/60">
                    <span className="text-[10px] text-[#929BA8] block">
                      {direction === "rtl" ? "الماء الكلي" : "Body Water"}
                    </span>
                    <span className="text-sm font-bold text-[#E5E9EF] mt-0.5 block">
                      {scan.totalBodyWaterKg != null ? `${scan.totalBodyWaterKg} kg` : "—"}
                    </span>
                  </div>
                </div>

                <div className="pt-2 text-[10px] text-[#929BA8] flex items-center justify-between border-t border-[#343B46]/40">
                  <span>Diagnostic Scan #{scan.id}</span>
                  <span className="flex items-center gap-1 text-[#AEB7C2]">
                    <Clock className="w-3 h-3" />
                    {new Date(scan.createdAtUtc).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
