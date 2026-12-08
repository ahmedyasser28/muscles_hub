"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Play,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Layers,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { getCoachingPlan, getPlanDays, startWorkoutSession } from "@/lib/api/trainee";
import { CoachingPlan, PlanDay } from "@/types/trainee";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export default function PlanDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const planId = parseInt(id, 10);

  const { direction } = useLanguage();
  const router = useRouter();

  const [plan, setPlan] = useState<CoachingPlan | null>(null);
  const [days, setDays] = useState<PlanDay[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [startingDayId, setStartingDayId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [expandedDayId, setExpandedDayId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    if (isNaN(planId)) return;

    (async () => {
      try {
        const [planData, daysData] = await Promise.all([
          getCoachingPlan(planId),
          getPlanDays(planId),
        ]);
        if (!active) return;
        setPlan(planData);
        setDays(daysData || []);
        if (daysData && daysData.length > 0) {
          setExpandedDayId(daysData[0].id);
        }
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load plan schedule";
        setErrorMessage(msg);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [planId]);

  const handleStartSession = async (dayId: number) => {
    setStartingDayId(dayId);
    setErrorMessage(null);
    try {
      const session = await startWorkoutSession(planId, dayId);
      router.push(`/trainee/workouts/session/${session.id}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to start workout session";
      setErrorMessage(msg);
      setStartingDayId(null);
    }
  };

  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-3">
        <Spinner size="lg" className="text-[#D6A85F]" />
        <p className="text-xs text-[#929BA8]">
          {direction === "rtl" ? "جاري تحميل تفاصيل الخطة التدريبية..." : "Loading program schedule..."}
        </p>
      </div>
    );
  }

  if (!plan) {
    return (
      <Card className="border-[#343B46] bg-[#171B23] p-8 text-center space-y-4">
        <div className="text-sm text-red-400">
          {errorMessage || (direction === "rtl" ? "الخطة غير موجودة أو غير مصرح بعرضها" : "Plan not found or inaccessible.")}
        </div>
        <Link href="/trainee/workouts">
          <Button variant="outline" size="sm">
            {direction === "rtl" ? "العودة للخطط" : "Back to Plans"}
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6 text-start max-w-5xl">
      {/* Top back navigation */}
      <div>
        <Link
          href="/trainee/workouts"
          className="inline-flex items-center gap-1.5 text-xs text-[#AEB7C2] hover:text-[#D6A85F] transition-colors mb-2"
        >
          <BackIcon className="w-3.5 h-3.5" />
          <span>{direction === "rtl" ? "الرجوع لكافة الخطط" : "All Workout Plans"}</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="champagne" size="sm" dot>
                {direction === "rtl" ? "تفاصيل الخطة" : "Active Program"}
              </Badge>
              <Badge variant="neutral" size="sm">
                {days.length} {direction === "rtl" ? "أيام" : "Days"}
              </Badge>
            </div>
            <h1 className="text-2xl font-black text-[#E5E9EF] tracking-tight">{plan.name}</h1>
            {plan.description && (
              <p className="text-xs text-[#929BA8] mt-1 max-w-2xl">{plan.description}</p>
            )}
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Program Summary Info */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-[#171B23] border border-[#343B46] space-y-1">
          <span className="text-[11px] font-semibold text-[#929BA8] uppercase block">
            {direction === "rtl" ? "المدرب المشرف" : "Assigned Coach"}
          </span>
          <div className="text-sm font-bold text-[#E5E9EF]">{plan.coachName || "Head Coach"}</div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#171B23] border border-[#343B46] space-y-1">
          <span className="text-[11px] font-semibold text-[#929BA8] uppercase block">
            {direction === "rtl" ? "تاريخ البداية والنهاية" : "Timeline Range"}
          </span>
          <div className="text-xs font-mono text-[#AEB7C2]">
            {plan.startDate} ~ {plan.endDate}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#171B23] border border-[#343B46] space-y-1">
          <span className="text-[11px] font-semibold text-[#929BA8] uppercase block">
            {direction === "rtl" ? "التردد الأسبوعي" : "Total Program Days"}
          </span>
          <div className="text-sm font-bold text-[#D6A85F]">{days.length} Workout Days</div>
        </div>
      </div>

      {/* Program Days List */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-[#E5E9EF] flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#D6A85F]" />
          <span>{direction === "rtl" ? "جدول الأيام والتمارين" : "Program Days & Exercises"}</span>
        </h2>

        {days.length === 0 ? (
          <Card className="border-[#343B46] bg-[#171B23] p-6 text-center text-xs text-[#929BA8]">
            {direction === "rtl"
              ? "لم يتم إضافة أيام تدريبية إلى هذه الخطة حتى الآن."
              : "No specific workout days or exercises have been added to this plan yet."}
          </Card>
        ) : (
          days.map((day, idx) => {
            const isExpanded = expandedDayId === day.id;
            const isStarting = startingDayId === day.id;

            return (
              <Card
                key={day.id}
                className="border-[#343B46] bg-[#171B23] overflow-hidden transition-all duration-200"
              >
                <div
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-[#222833]/40 transition-colors"
                  onClick={() => setExpandedDayId(isExpanded ? null : day.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#222833] border border-[#343B46] flex items-center justify-center text-xs font-bold text-[#D6A85F]">
                      D{idx + 1}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#E5E9EF]">{day.name}</h3>
                      <p className="text-xs text-[#929BA8]">
                        {day.planExercises?.length || 0} {direction === "rtl" ? "تمارين مقررة" : "prescribed exercises"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartSession(day.id);
                      }}
                      isLoading={isStarting}
                      leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
                    >
                      {direction === "rtl" ? "بدء جلسة التدريب" : "Start Workout"}
                    </Button>
                    <button className="text-[#929BA8] hover:text-[#E5E9EF] p-1">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isExpanded && day.planExercises && day.planExercises.length > 0 && (
                  <div className="border-t border-[#343B46]/70 p-4 sm:p-5 bg-[#090B10]/50 space-y-3">
                    {day.planExercises.map((exercise, eIdx) => (
                      <div
                        key={exercise.id}
                        className="p-3.5 rounded-xl bg-[#171B23] border border-[#343B46] space-y-2 text-start"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#E5E9EF] flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-[#222833] text-[10px] flex items-center justify-center text-[#D6A85F]">
                              {eIdx + 1}
                            </span>
                            {exercise.exerciseName}
                          </span>
                          <span className="text-[11px] text-[#AEB7C2]">
                            {exercise.sets?.length || 0} Sets
                          </span>
                        </div>

                        {exercise.sets && exercise.sets.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                            {exercise.sets.map((set) => (
                              <div
                                key={set.id}
                                className="p-2 rounded-lg bg-[#090B10] border border-[#343B46] text-center"
                              >
                                <span className="text-[10px] text-[#929BA8] block">Set {set.setNumber}</span>
                                <span className="text-xs font-bold text-[#D6A85F]">
                                  {set.targetReps} reps @ {set.targetWeightKg} kg
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
