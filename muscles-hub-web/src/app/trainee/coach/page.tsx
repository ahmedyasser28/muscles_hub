"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  UserCheck,
  Search,
  Calendar,
  AlertTriangle,
  History,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Mail,
  UserX,
  FileWarning,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  getActiveCoachForTrainee,
  getTraineeRelationshipHistory,
  CoachTraineeRelationshipItem,
} from "@/lib/api/relationships";

export default function TraineeMyCoachPage() {
  const { direction } = useLanguage();
  const { user } = useAuth();
  const isRtl = direction === "rtl";
  const Arrow = isRtl ? ArrowLeft : ArrowRight;

  const [isLoading, setIsLoading] = useState(true);
  const [activeCoach, setActiveCoach] = useState<CoachTraineeRelationshipItem | null>(null);
  const [history, setHistory] = useState<CoachTraineeRelationshipItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      if (!user?.id) return;
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const traineeId = Number(user.id);
        const [active, past] = await Promise.all([
          getActiveCoachForTrainee(traineeId).catch((err: any) => {
            // A 404 indicates no active coach relationship exists - this is a valid empty state, not an application error
            if (err?.status === 404 || err?.message?.includes("404")) return null;
            throw err;
          }),
          getTraineeRelationshipHistory(traineeId).catch((err: any) => {
            if (err?.status === 404 || err?.message?.includes("404")) return [];
            throw err;
          }),
        ]);

        const isRealActive = Boolean(
          active &&
          active.id &&
          active.coachName &&
          (active.status === "Active" || (active.status as any) === 0)
        );
        setActiveCoach(isRealActive ? active : null);
        setHistory(Array.isArray(past) ? past.filter((r) => r && r.id) : []);
      } catch (err: any) {
        setErrorMsg(err.message || (isRtl ? "فشل تحميل بيانات المدرب." : "Failed to load coach data."));
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [user]);

  function formatSafeDate(dateVal?: string | Date | null): string {
    if (!dateVal) return "—";
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(isRtl ? "ar-EG" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  return (
    <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#343B46] pb-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E5E9EF] flex items-center gap-3">
                <UserCheck className="w-8 h-8 text-[#D6A85F]" />
                {isRtl ? "مدربي المشرف وسجل التدريب" : "My Active Coach & Coaching History"}
              </h1>
              <p className="text-sm text-[#9FA8B6] mt-1">
                {isRtl
                  ? "معلومات مدربك المعتمد المشرف على خططك التدريبية والغذائية، مع تاريخ الانتقالات السابقة."
                  : "Details about your active certified coach supervising your workouts & nutrition."}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/trainee/complaints">
                <Button variant="outline" className="border-red-500/40 text-red-400 hover:bg-red-950/40">
                  <FileWarning className="w-4 h-4 me-2" />
                  {isRtl ? "تقديم شكوى" : "File a Complaint"}
                </Button>
              </Link>

              <Link href="/trainee/coaches">
                <Button className="bg-[#D6A85F] hover:bg-[#c4974f] text-[#090B10] font-bold">
                  <Search className="w-4 h-4 me-2" />
                  {activeCoach
                    ? isRtl
                      ? "طلب تغيير المدرب"
                      : "Change Coach"
                    : isRtl
                    ? "اختيار مدرب"
                    : "Find a Coach"}
                </Button>
              </Link>
            </div>
          </div>

          {/* Error Alert */}
          {errorMsg && (
            <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/50 text-red-200 text-sm flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 text-[#9FA8B6]">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p>{isRtl ? "جاري تحميل بيانات المدرب..." : "Loading coach information..."}</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Active Coach Card */}
              {activeCoach ? (
                <Card className="bg-[#141820] border-[#D6A85F]/50 shadow-xl shadow-black/50 overflow-hidden">
                  <div className="h-2 bg-gradient-to-r from-[#D6A85F] via-[#E5C388] to-[#D6A85F]" />
                  <CardContent className="p-6 sm:p-8">
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                      <div className="flex items-center gap-5">
                        <div className="w-16 h-16 rounded-2xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] text-2xl font-black shrink-0 shadow-lg shadow-black/40">
                          {activeCoach.coachName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-3">
                            <h2 className="text-2xl font-bold text-[#E5E9EF]">{activeCoach.coachName}</h2>
                            <Badge variant="success" className="bg-emerald-950/70 text-emerald-300 border-emerald-500/40">
                              {isRtl ? "نشط حالياً" : "Active Coach"}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-[#9FA8B6] mt-1.5 flex-wrap">
                            <span className="flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-[#D6A85F]" />
                              {activeCoach.coachEmail}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#D6A85F]" />
                              {isRtl ? "تاريخ بدء الإشراف:" : "Coaching started:"}{" "}
                              {new Date(activeCoach.startedAtUtc).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-stretch sm:self-auto">
                        <Link href="/trainee/workouts" className="flex-1 sm:flex-initial">
                          <Button variant="outline" className="w-full border-[#343B46] text-[#E5E9EF] hover:bg-[#222833]">
                            {isRtl ? "البرامج التدريبية" : "Workouts"}
                          </Button>
                        </Link>
                        <Link href="/trainee/coaches" className="flex-1 sm:flex-initial">
                          <Button className="w-full bg-[#D6A85F] hover:bg-[#c4974f] text-[#090B10] font-semibold">
                            {isRtl ? "طلب تغيير المدرب" : "Change Coach"}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                /* No Active Coach State - Designed Friendly Empty State */
                <Card className="bg-[#141820] border-[#343B46] p-8 sm:p-10 text-center space-y-5">
                  <div className="w-16 h-16 rounded-2xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] mx-auto shadow-lg shadow-black/40">
                    <UserX className="w-8 h-8" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl sm:text-2xl font-bold text-[#E5E9EF]">
                      {isRtl ? "ليس لديك مدرب مشرف حالياً" : "You don't have an assigned Coach yet."}
                    </h3>
                    <p className="text-sm text-[#9FA8B6] max-w-lg mx-auto leading-relaxed">
                      {isRtl
                        ? "أنت غير مرتبط بمدرب معتمد حالياً. يمكنك تصفح دليل المدربين المعتمدين، والاطلاع على خبراتهم وتخصصاتهم وسعتهم المتاحة، ثم إرسال طلب تدريب لبدء خططك الرياضية والغذائية."
                        : "You are not currently paired with a personal coach. You can browse our certified coaches directory, check their specialties and athlete capacity, and send an assignment request to start receiving tailored workout and nutrition plans."}
                    </p>
                  </div>
                  <div className="pt-2">
                    <Link href="/trainee/coaches" className="inline-block">
                      <Button className="bg-[#D6A85F] hover:bg-[#c4974f] text-[#090B10] font-bold px-6 py-2.5">
                        <Search className="w-4 h-4 me-2" />
                        {isRtl ? "تصفح دليل المدربين والتقديم" : "Find a Coach"}
                      </Button>
                    </Link>
                  </div>
                </Card>
              )}

              {/* Coaching History Timeline */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-[#E5E9EF] flex items-center gap-2">
                  <History className="w-5 h-5 text-[#D6A85F]" />
                  {isRtl ? "سجل العلاقات والمدربين السابقين" : "Coaching Relationship History"}
                </h3>

                {history.length === 0 ? (
                  <p className="text-sm text-[#6F7A8A] italic">
                    {isRtl ? "لا توجد سجلات تدريب سابقة." : "No prior coaching records found."}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {history.map((rel) => {
                      const isRelActive = rel.status === "Active";

                      return (
                        <div
                          key={rel.id}
                          className="p-4 rounded-xl bg-[#141820] border border-[#343B46] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] font-bold shrink-0">
                              {(rel.coachName || "Coach").charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#E5E9EF]">{rel.coachName || (isRtl ? "مدرب" : "Coach")}</span>
                                <Badge
                                  variant={
                                    isRelActive
                                      ? "success"
                                      : rel.status === "Transferred"
                                      ? "warning"
                                      : "neutral"
                                  }
                                >
                                  {rel.status === "Active"
                                    ? isRtl
                                      ? "نشط"
                                      : "Active"
                                    : rel.status === "Transferred"
                                    ? isRtl
                                      ? "تم الانتقال"
                                      : "Transferred"
                                    : isRtl
                                    ? "منتهي"
                                    : "Terminated"}
                                </Badge>
                              </div>
                              <p className="text-xs text-[#9FA8B6] mt-0.5">
                                {isRtl ? "بدأ التدريب:" : "Started:"}{" "}
                                {formatSafeDate(rel.startedAtUtc)}
                                {rel.endedAtUtc && (
                                  <>
                                    {" — "}
                                    {isRtl ? "انتهى:" : "Ended:"}{" "}
                                    {formatSafeDate(rel.endedAtUtc)}
                                  </>
                                )}
                              </p>
                              {rel.terminationReason && (
                                <p className="text-xs text-[#6F7A8A] mt-1 italic">
                                  {isRtl ? "سبب الانتقال / الإنهاء:" : "Reason:"} {rel.terminationReason}
                                </p>
                              )}
                            </div>
                          </div>

                          <span className="text-xs text-[#6F7A8A]">
                            {isRtl ? "سجل رقم #" : "Record #"}{rel.id}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
    </div>
  );
}
