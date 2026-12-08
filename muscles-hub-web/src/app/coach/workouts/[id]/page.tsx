"use client";

import React, { useState, useEffect, useTransition, useCallback, use } from "react";
import Link from "next/link";
import {
  Dumbbell,
  ChevronRight,
  ChevronLeft,
  PlusCircle,
  Trash2,
  TrendingUp,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Layers,
  Sparkles,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  getCoachPlan,
  getPlanDays,
  createPlanDay,
  deletePlanDay,
  getExercises,
  addExerciseToDay,
  deletePlanExercise,
  getPlanProgress,
  getPlanOverloadRecommendations,
  activateCoachingPlan,
  cancelCoachingPlan,
} from "@/lib/api/coach";
import { CoachingPlan, PlanDay } from "@/types/trainee";
import { Exercise, PlanProgress, OverloadRecommendations, PrescribedSetPayload } from "@/types/coach";

export default function CoachPlanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const planId = parseInt(resolvedParams.id, 10);

  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  const [isLoading, setIsLoading] = useState(true);
  const [, startTransition] = useTransition();

  const [plan, setPlan] = useState<CoachingPlan | null>(null);
  const [days, setDays] = useState<PlanDay[]>([]);
  const [exercisesList, setExercisesList] = useState<Exercise[]>([]);
  const [progress, setProgress] = useState<PlanProgress | null>(null);
  const [overload, setOverload] = useState<OverloadRecommendations | null>(null);
  const [activeTab, setActiveTab] = useState<"DAYS" | "OVERLOAD">("DAYS");

  // Add Day Modal
  const [addDayModalOpen, setAddDayModalOpen] = useState(false);
  const [dayName, setDayName] = useState("");
  const [dayOrder, setDayOrder] = useState("1");
  const [daySessionsPerWeek, setDaySessionsPerWeek] = useState("2");
  const [dayError, setDayError] = useState("");
  const [isSubmittingDay, setIsSubmittingDay] = useState(false);

  // Add Exercise Modal
  const [addExModalOpen, setAddExModalOpen] = useState(false);
  const [targetDayId, setTargetDayId] = useState<number | null>(null);
  const [selectedExId, setSelectedExId] = useState("");
  const [exOrder, setExOrder] = useState("1");
  const [sets, setSets] = useState<PrescribedSetPayload[]>([
    { setNumber: 1, targetMinReps: 8, targetMaxReps: 12, targetWeightKg: 60 },
    { setNumber: 2, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 65 },
  ]);
  const [exError, setExError] = useState("");
  const [isSubmittingEx, setIsSubmittingEx] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [pRes, dRes, exRes, progRes, overRes] = await Promise.allSettled([
        getCoachPlan(planId),
        getPlanDays(planId),
        getExercises(),
        getPlanProgress(planId),
        getPlanOverloadRecommendations(planId),
      ]);

      if (pRes.status === "fulfilled") setPlan(pRes.value);
      if (dRes.status === "fulfilled") setDays(dRes.value);
      if (exRes.status === "fulfilled") setExercisesList(exRes.value);
      if (progRes.status === "fulfilled") setProgress(progRes.value);
      if (overRes.status === "fulfilled") setOverload(overRes.value);
    } catch (err) {
      console.error("Failed to load plan detail:", err);
    } finally {
      setIsLoading(false);
    }
  }, [planId]);

  useEffect(() => {
    startTransition(() => {
      loadData();
    });
  }, [loadData]);

  async function handleCreateDay(e: React.FormEvent) {
    e.preventDefault();
    if (!dayName.trim()) {
      setDayError(isRtl ? "اسم اليوم التدريبي مطلوب." : "Day name is required.");
      return;
    }

    setIsSubmittingDay(true);
    setDayError("");

    try {
      await createPlanDay(planId, {
        name: dayName.trim(),
        order: parseInt(dayOrder, 10) || 1,
        sessionsPerWeek: parseInt(daySessionsPerWeek, 10) || 1,
      });

      setAddDayModalOpen(false);
      setDayName("");
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create day";
      setDayError(msg);
    } finally {
      setIsSubmittingDay(false);
    }
  }

  async function handleDeleteDay(dayId: number) {
    if (!confirm(isRtl ? "هل أنت متأكد من حذف هذا اليوم التدريبي؟" : "Are you sure you want to delete this plan day?")) {
      return;
    }
    try {
      await deletePlanDay(planId, dayId);
      await loadData();
    } catch (err) {
      console.error("Failed to delete day:", err);
      alert(isRtl ? "تعذر حذف اليوم التدريبي." : "Could not delete plan day.");
    }
  }

  function handleOpenAddExercise(dayId: number) {
    setTargetDayId(dayId);
    setSelectedExId(exercisesList.length > 0 ? exercisesList[0].id.toString() : "");
    setExOrder("1");
    setSets([
      { setNumber: 1, targetMinReps: 8, targetMaxReps: 12, targetWeightKg: 60 },
      { setNumber: 2, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 65 },
    ]);
    setExError("");
    setAddExModalOpen(true);
  }

  function handleAddSetRow() {
    const nextSetNumber = sets.length + 1;
    setSets([...sets, { setNumber: nextSetNumber, targetMinReps: 8, targetMaxReps: 12, targetWeightKg: 60 }]);
  }

  function handleRemoveSetRow(index: number) {
    if (sets.length <= 1) return;
    const nextSets = sets.filter((_, i) => i !== index).map((s, idx) => ({ ...s, setNumber: idx + 1 }));
    setSets(nextSets);
  }

  function handleUpdateSetRow(index: number, field: keyof PrescribedSetPayload, value: number) {
    const nextSets = [...sets];
    nextSets[index] = { ...nextSets[index], [field]: value };
    setSets(nextSets);
  }

  async function handleAddExerciseSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!targetDayId || !selectedExId) {
      setExError(isRtl ? "يرجى اختيار التمرين." : "Please select an exercise.");
      return;
    }

    setIsSubmittingEx(true);
    setExError("");

    try {
      await addExerciseToDay(planId, targetDayId, {
        exerciseId: parseInt(selectedExId, 10),
        order: parseInt(exOrder, 10) || 1,
        sets: sets.map((s) => ({
          setNumber: s.setNumber,
          targetMinReps: Number(s.targetMinReps),
          targetMaxReps: Number(s.targetMaxReps),
          targetWeightKg: Number(s.targetWeightKg),
        })),
      });

      setAddExModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to add exercise";
      setExError(msg);
    } finally {
      setIsSubmittingEx(false);
    }
  }

  async function handleDeleteExercise(dayId: number, planExerciseId: number) {
    if (!confirm(isRtl ? "هل أنت متأكد من حذف هذا التمرين من اليوم؟" : "Remove exercise from this day?")) {
      return;
    }
    try {
      await deletePlanExercise(planId, dayId, planExerciseId);
      await loadData();
    } catch (err) {
      console.error("Failed to delete exercise:", err);
      alert(isRtl ? "تعذر حذف التمرين." : "Could not remove exercise.");
    }
  }

  async function handleActivate() {
    try {
      await activateCoachingPlan(planId);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to activate";
      alert(msg);
    }
  }

  async function handleCancel() {
    if (!confirm(isRtl ? "هل تريد إلغاء الخطة التدريبية؟" : "Cancel this coaching plan?")) return;
    try {
      await cancelCoachingPlan(planId);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to cancel";
      alert(msg);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 text-xs text-[#929BA8]">
            <Link href="/coach/workouts" className="hover:text-[#D6A85F]">
              {isRtl ? "الخطط التدريبية" : "Workout Plans"}
            </Link>
            <Chevron className="w-3 h-3" />
            <span className="text-[#E5E9EF] font-semibold">{plan ? plan.name : `#${planId}`}</span>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p className="text-sm text-[#929BA8]">
                {isRtl ? "جاري تحميل تفاصيل الخطة التدريبية..." : "Loading plan architecture..."}
              </p>
            </div>
          ) : !plan ? (
            <Card className="bg-[#171B23] border-[#343B46] text-center p-12">
              <AlertCircle className="w-12 h-12 text-red-400 mx-auto opacity-50 mb-3" />
              <h3 className="text-lg font-bold text-[#E5E9EF]">
                {isRtl ? "الخطة غير موجودة أو غير مصرح بالوصول إليها" : "Coaching Plan Not Found"}
              </h3>
              <p className="text-sm text-[#929BA8] max-w-md mx-auto mt-1 mb-6">
                {isRtl
                  ? "تأكد من أن هذه الخطة تابعة لحسابك كمدرب مسجل."
                  : "Verify that this plan belongs to your authenticated coach account."}
              </p>
              <Link href="/coach/workouts">
                <Button variant="primary" size="sm">
                  {isRtl ? "العودة للخطط" : "Back to Plans"}
                </Button>
              </Link>
            </Card>
          ) : (
            <>
              {/* Plan Banner */}
              <div className="rounded-2xl border border-[#343B46] bg-[#171B23] p-6 sm:p-8 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-start">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={plan.status === 1 ? "success" : plan.status === 0 ? "neutral" : "danger"} size="sm">
                      {plan.status === 1 ? "Active" : plan.status === 0 ? "Draft" : "Cancelled"}
                    </Badge>
                    <Badge variant="champagne" size="sm">
                      {isRtl ? `الرياضي: ${plan.traineeName}` : `Athlete: ${plan.traineeName}`}
                    </Badge>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-[#E5E9EF] tracking-tight">
                    {plan.name}
                  </h1>
                  <p className="text-sm text-[#929BA8] max-w-2xl leading-relaxed">
                    {plan.description || (isRtl ? "برنامج تدريبي مخصص." : "Structured progressive workout plan.")}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#AEB7C2] pt-1">
                    <span>
                      {isRtl ? "الجدول:" : "Timeline:"} {plan.startDate} → {plan.endDate}
                    </span>
                    <span>•</span>
                    <span>
                      {days.length} {isRtl ? "أيام تدريبية محددة" : "Prescribed Plan Days"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                  {plan.status === 0 && (
                    <Button variant="primary" size="sm" onClick={handleActivate} leftIcon={<CheckCircle2 className="w-4 h-4" />}>
                      {isRtl ? "تفعيل الخطة الآن" : "Activate Plan"}
                    </Button>
                  )}
                  {plan.status === 1 && (
                    <Button variant="secondary" size="sm" onClick={handleCancel} leftIcon={<XCircle className="w-4 h-4 text-red-400" />}>
                      {isRtl ? "إلغاء الخطة" : "Cancel Plan"}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setDayOrder((days.length + 1).toString());
                      setDayName("");
                      setAddDayModalOpen(true);
                    }}
                    leftIcon={<PlusCircle className="w-4 h-4" />}
                  >
                    {isRtl ? "إضافة يوم تدريب" : "Add Plan Day"}
                  </Button>
                </div>
              </div>

              {/* Navigation Tabs (Days vs Progressive Overload) */}
              <div className="flex items-center gap-2 border-b border-[#343B46] pb-2">
                <button
                  onClick={() => setActiveTab("DAYS")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === "DAYS"
                      ? "bg-[#222833] text-[#D6A85F] border border-[#D6A85F]/40 shadow-sm"
                      : "text-[#929BA8] hover:text-[#E5E9EF]"
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>{isRtl ? "الأيام والتمارين الموصوفة" : "Plan Days & Prescribed Sets"}</span>
                </button>
                <button
                  onClick={() => setActiveTab("OVERLOAD")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === "OVERLOAD"
                      ? "bg-[#222833] text-[#D6A85F] border border-[#D6A85F]/40 shadow-sm"
                      : "text-[#929BA8] hover:text-[#E5E9EF]"
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-[#D6A85F]" />
                  <span>{isRtl ? "توصيات الزيادة التدريجية (Overload)" : "Progress & Overload Insights"}</span>
                </button>
              </div>

              {/* Tab 1: Days & Exercises */}
              {activeTab === "DAYS" && (
                <div className="space-y-6">
                  {days.length === 0 ? (
                    <Card className="bg-[#171B23] border-[#343B46] text-center p-12">
                      <Layers className="w-12 h-12 text-[#929BA8] mx-auto opacity-40 mb-3" />
                      <h3 className="text-lg font-bold text-[#E5E9EF]">
                        {isRtl ? "لم يتم إضافة أيام تدريبية لهذه الخطة بعد" : "No Plan Days Configured Yet"}
                      </h3>
                      <p className="text-sm text-[#929BA8] max-w-md mx-auto mt-1 mb-6">
                        {isRtl
                          ? "قم بتقسيم الخطة إلى أيام (مثل: Push Day، Leg Day) ثم أضف التمارين والمجموعات المستهدفة."
                          : "Split this block into training days (e.g. Push, Pull, Legs) and prescribe sets and rep targets."}
                      </p>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setDayOrder("1");
                          setDayName("");
                          setAddDayModalOpen(true);
                        }}
                      >
                        {isRtl ? "إضافة اليوم الأول" : "Add First Day"}
                      </Button>
                    </Card>
                  ) : (
                    days.map((day) => (
                      <Card key={day.id} className="bg-[#171B23] border-[#343B46] text-start">
                        <CardHeader className="p-5 border-b border-[#343B46] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center font-bold text-sm text-[#D6A85F]">
                              {day.order}
                            </div>
                            <div>
                              <CardTitle className="text-base font-bold text-[#E5E9EF]">
                                {day.name}
                              </CardTitle>
                              <CardDescription className="text-xs text-[#929BA8]">
                                {day.sessionsPerWeek} {isRtl ? "جلسات في الأسبوع" : "Sessions per week"} • {day.planExercises?.length || 0} {isRtl ? "تمارين" : "Exercises"}
                              </CardDescription>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleOpenAddExercise(day.id)}
                              leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
                            >
                              {isRtl ? "وصف تمرين" : "Add Exercise"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteDay(day.id)}
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                              title="Delete Day"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </CardHeader>

                        <CardContent className="p-5 space-y-3">
                          {(!day.planExercises || day.planExercises.length === 0) ? (
                            <p className="text-xs text-[#929BA8] py-4 text-center">
                              {isRtl ? "لا توجد تمارين مضافة في هذا اليوم. انقر على 'وصف تمرين'." : "No exercises added to this day yet. Click 'Add Exercise'."}
                            </p>
                          ) : (
                            day.planExercises.map((pe) => (
                              <div
                                key={pe.id}
                                className="p-4 rounded-xl bg-[#222833]/50 border border-[#343B46] flex flex-col md:flex-row md:items-center justify-between gap-4"
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-lg bg-[#171B23] border border-[#343B46] text-[#D6A85F] text-xs font-bold flex items-center justify-center">
                                      {pe.order}
                                    </span>
                                    <h4 className="text-sm font-bold text-[#E5E9EF]">{pe.exerciseName}</h4>
                                  </div>
                                  {/* Sets Badges */}
                                  <div className="flex flex-wrap items-center gap-2 pt-1">
                                    {pe.sets.map((st) => (
                                      <div
                                        key={st.id}
                                        className="px-2.5 py-1 rounded-lg bg-[#171B23] border border-[#343B46] text-[11px] text-[#AEB7C2]"
                                      >
                                        <span className="text-[#D6A85F] font-bold me-1">#{st.setNumber}:</span>
                                        <span>
                                          {st.targetReps || `${(st as unknown as { targetMinReps?: number }).targetMinReps || 8}-${(st as unknown as { targetMaxReps?: number }).targetMaxReps || 12}`} reps @ {st.targetWeightKg} kg
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteExercise(day.id, pe.id)}
                                  className="text-red-400 hover:text-red-300 hover:bg-red-500/10 self-end md:self-center"
                                >
                                  <Trash2 className="w-3.5 h-3.5 me-1" />
                                  <span>{isRtl ? "حذف" : "Remove"}</span>
                                </Button>
                              </div>
                            ))
                          )}
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              )}

              {/* Tab 2: Progress & Progressive Overload Insights */}
              {activeTab === "OVERLOAD" && (
                <div className="space-y-6 text-start">
                  {/* Progress Stats Summary */}
                  {progress && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <Card className="bg-[#171B23] border-[#343B46]">
                        <CardHeader className="p-4 pb-2">
                          <CardTitle className="text-xs text-[#929BA8]">{isRtl ? "نسبة الالتزام" : "Adherence Rate"}</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                          <div className="text-2xl font-bold text-[#D6A85F]">
                            {progress.adherencePercentage}%
                          </div>
                          <p className="text-[11px] text-[#AEB7C2] mt-1">
                            {isRtl ? "معدل الحضور والتنفيذ" : "Calculated attendance"}
                          </p>
                        </CardContent>
                      </Card>

                      <Card className="bg-[#171B23] border-[#343B46]">
                        <CardHeader className="p-4 pb-2">
                          <CardTitle className="text-xs text-[#929BA8]">{isRtl ? "الجلسات المكتملة" : "Completed Sessions"}</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                          <div className="text-2xl font-bold text-[#E5E9EF]">
                            {progress.completedSessionsCount}
                          </div>
                          <p className="text-[11px] text-[#AEB7C2] mt-1">
                            {isRtl ? `من أصل ${progress.expectedSessions} متوقعة` : `Out of ${progress.expectedSessions} expected`}
                          </p>
                        </CardContent>
                      </Card>

                      <Card className="bg-[#171B23] border-[#343B46]">
                        <CardHeader className="p-4 pb-2">
                          <CardTitle className="text-xs text-[#929BA8]">{isRtl ? "مدة الخطة" : "Total Days"}</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                          <div className="text-2xl font-bold text-[#E5E9EF]">
                            {progress.totalDays} {isRtl ? "يوم" : "Days"}
                          </div>
                          <p className="text-[11px] text-[#AEB7C2] mt-1">
                            {isRtl ? "مدة البلوك الكامل" : "Prescribed duration"}
                          </p>
                        </CardContent>
                      </Card>

                      <Card className="bg-[#171B23] border-[#343B46]">
                        <CardHeader className="p-4 pb-2">
                          <CardTitle className="text-xs text-[#929BA8]">{isRtl ? "جلسات إضافية" : "Extra Sessions"}</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                          <div className="text-2xl font-bold text-emerald-400">
                            +{progress.extraSessionsCount}
                          </div>
                          <p className="text-[11px] text-[#AEB7C2] mt-1">
                            {isRtl ? "جلسات زائدة عن الجدول" : "Volume beyond schedule"}
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {/* Overload Recommendations */}
                  <Card className="bg-[#171B23] border-[#343B46]">
                    <CardHeader className="p-5 border-b border-[#343B46]">
                      <CardTitle className="text-base font-bold text-[#E5E9EF] flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#D6A85F]" />
                        <span>{isRtl ? "محرك الزيادة التدريجية للأوزان (Progressive Overload Engine)" : "Automated Progressive Overload Recommendations"}</span>
                      </CardTitle>
                      <CardDescription className="text-xs text-[#929BA8] mt-1">
                        {overload?.message || (isRtl ? "تحليل جلسات الرياضي الأخيرة لتقديم توصيات زيادة الأوزان والتكرارات." : "Evaluates session performance trends against prescribed targets.")}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-5 space-y-3">
                      {(!overload || !overload.recommendations || overload.recommendations.length === 0) ? (
                        <div className="text-center py-8 space-y-2">
                          <TrendingUp className="w-10 h-10 text-[#929BA8] mx-auto opacity-50" />
                          <p className="text-xs text-[#929BA8]">
                            {isRtl
                              ? "لا تتوفر توصيات زيادة أوزان بعد. يحتاج الرياضي لإكمال جلسات متتالية لتوليد التوصيات."
                              : "No progressive overload recommendations yet. Athlete needs to complete consecutive logged sessions."}
                          </p>
                        </div>
                      ) : (
                        overload.recommendations.map((rec, i) => (
                          <div
                            key={i}
                            className="p-4 rounded-xl bg-[#222833]/60 border border-[#343B46] space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-bold text-[#E5E9EF]">{rec.exerciseName}</h4>
                                <Badge variant="champagne" size="sm">
                                  Set #{rec.setNumber}
                                </Badge>
                              </div>
                              <Badge variant={rec.recommendationStatus === "IncreaseWeight" ? "success" : "neutral"} size="sm">
                                {rec.recommendationStatus}
                              </Badge>
                            </div>
                            <p className="text-xs text-[#AEB7C2] leading-relaxed">{rec.message}</p>
                            <div className="flex items-center gap-4 text-[11px] text-[#929BA8] pt-1">
                              <span>
                                {isRtl ? "الهدف الحالي:" : "Current Target:"} {rec.targetMinReps}-{rec.targetMaxReps} reps @ {rec.targetWeightKg} kg
                              </span>
                              <span>•</span>
                              <span>
                                {isRtl ? "الجلسات الناجحة المتتالية:" : "Consecutive Successes:"} {rec.consecutiveSuccessfulSessions}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}
            </>
          )}

          {/* Modal: Add Day */}
          {addDayModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-[#343B46] bg-[#171B23] p-6 shadow-2xl space-y-5 text-start animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <h3 className="text-lg font-bold text-[#E5E9EF] flex items-center gap-2">
                    <Layers className="w-5 h-5 text-[#D6A85F]" />
                    <span>{isRtl ? "إضافة يوم تدريبي جديد" : "Add Training Day"}</span>
                  </h3>
                  <button onClick={() => setAddDayModalOpen(false)} className="p-1 rounded-lg text-[#929BA8] hover:text-[#E5E9EF]">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {dayError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{dayError}</span>
                  </div>
                )}

                <form onSubmit={handleCreateDay} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#E5E9EF]">
                      {isRtl ? "اسم اليوم التدريبي *" : "Day Name *"}
                    </label>
                    <Input
                      placeholder={isRtl ? "مثال: Push Day A أو Leg Hypertrophy" : "e.g. Push Day A or Leg Hypertrophy"}
                      value={dayName}
                      onChange={(e) => setDayName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "ترتيب اليوم *" : "Order *"}
                      </label>
                      <Input
                        type="number"
                        min="1"
                        value={dayOrder}
                        onChange={(e) => setDayOrder(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "الجلسات أسبوعياً *" : "Sessions/Week *"}
                      </label>
                      <Input
                        type="number"
                        min="1"
                        value={daySessionsPerWeek}
                        onChange={(e) => setDaySessionsPerWeek(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setAddDayModalOpen(false)} disabled={isSubmittingDay}>
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={isSubmittingDay} isLoading={isSubmittingDay}>
                      {isRtl ? "إضافة اليوم" : "Save Day"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Add Exercise to Day */}
          {addExModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <div className="w-full max-w-xl rounded-2xl border border-[#343B46] bg-[#171B23] p-6 shadow-2xl space-y-5 text-start animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <h3 className="text-lg font-bold text-[#E5E9EF] flex items-center gap-2">
                    <Dumbbell className="w-5 h-5 text-[#D6A85F]" />
                    <span>{isRtl ? "وصف تمرين وتحديد المجموعات" : "Prescribe Exercise & Sets"}</span>
                  </h3>
                  <button onClick={() => setAddExModalOpen(false)} className="p-1 rounded-lg text-[#929BA8] hover:text-[#E5E9EF]">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {exError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{exError}</span>
                  </div>
                )}

                <form onSubmit={handleAddExerciseSubmit} className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2 space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "اختر التمرين من المكتبة *" : "Select Exercise *"}
                      </label>
                      <select
                        className="w-full rounded-xl border border-[#343B46] bg-[#090B10] px-3.5 py-2.5 text-sm text-[#E5E9EF] focus:border-[#D6A85F] focus:outline-none transition-colors"
                        value={selectedExId}
                        onChange={(e) => setSelectedExId(e.target.value)}
                        required
                      >
                        {exercisesList.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "الترتيب باليوم *" : "Order *"}
                      </label>
                      <Input
                        type="number"
                        min="1"
                        value={exOrder}
                        onChange={(e) => setExOrder(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  {/* Prescribed Sets Table */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#E5E9EF]">
                        {isRtl ? "المجموعات الموصوفة (Sets)" : "Prescribed Sets"}
                      </label>
                      <button
                        type="button"
                        onClick={handleAddSetRow}
                        className="text-xs font-semibold text-[#D6A85F] hover:underline cursor-pointer"
                      >
                        + {isRtl ? "إضافة مجموعة" : "Add Set"}
                      </button>
                    </div>

                    <div className="space-y-2">
                      {sets.map((s, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 p-2 rounded-xl bg-[#222833]/60 border border-[#343B46]"
                        >
                          <span className="w-7 text-center font-bold text-xs text-[#D6A85F]">
                            #{s.setNumber}
                          </span>
                          <div className="flex-1 grid grid-cols-3 gap-2">
                            <div>
                              <span className="text-[10px] text-[#929BA8] block">Min Reps</span>
                              <input
                                type="number"
                                min="1"
                                className="w-full rounded-lg border border-[#343B46] bg-[#090B10] px-2 py-1 text-xs text-[#E5E9EF]"
                                value={s.targetMinReps}
                                onChange={(e) => handleUpdateSetRow(idx, "targetMinReps", parseInt(e.target.value, 10) || 1)}
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-[#929BA8] block">Max Reps</span>
                              <input
                                type="number"
                                min="1"
                                className="w-full rounded-lg border border-[#343B46] bg-[#090B10] px-2 py-1 text-xs text-[#E5E9EF]"
                                value={s.targetMaxReps}
                                onChange={(e) => handleUpdateSetRow(idx, "targetMaxReps", parseInt(e.target.value, 10) || 1)}
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-[#929BA8] block">Weight (kg)</span>
                              <input
                                type="number"
                                min="0"
                                step="0.5"
                                className="w-full rounded-lg border border-[#343B46] bg-[#090B10] px-2 py-1 text-xs text-[#E5E9EF]"
                                value={s.targetWeightKg}
                                onChange={(e) => handleUpdateSetRow(idx, "targetWeightKg", parseFloat(e.target.value) || 0)}
                              />
                            </div>
                          </div>
                          {sets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSetRow(idx)}
                              className="p-1 text-red-400 hover:text-red-300"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setAddExModalOpen(false)} disabled={isSubmittingEx}>
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={isSubmittingEx} isLoading={isSubmittingEx}>
                      {isRtl ? "إضافة التمرين" : "Prescribe Exercise"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
