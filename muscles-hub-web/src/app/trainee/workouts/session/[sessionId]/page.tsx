"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Save,
  AlertCircle,
  Flag,
  ArrowLeft,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { getWorkoutSession, recordPerformance, completeWorkoutSession } from "@/lib/api/trainee";
import { WorkoutSession } from "@/types/trainee";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";

export default function ActiveSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = use(params);
  const parsedSessionId = parseInt(sessionId, 10);

  const { direction } = useLanguage();
  const router = useRouter();

  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingSet, setIsLoggingSet] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [sessionNotes, setSessionNotes] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Performance Logger Inputs
  const [planExerciseSetId, setPlanExerciseSetId] = useState("");
  const [actualReps, setActualReps] = useState("10");
  const [actualWeightKg, setActualWeightKg] = useState("50");

  const refreshSession = async () => {
    try {
      const data = await getWorkoutSession(parsedSessionId);
      setSession(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load workout session";
      setFeedback({ type: "error", text: msg });
    }
  };

  useEffect(() => {
    let active = true;
    if (isNaN(parsedSessionId)) return;

    (async () => {
      try {
        const data = await getWorkoutSession(parsedSessionId);
        if (!active) return;
        setSession(data);
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load workout session";
        setFeedback({ type: "error", text: msg });
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [parsedSessionId]);

  const handleRecordSet = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const setId = parseInt(planExerciseSetId, 10);
    const reps = parseInt(actualReps, 10);
    const weight = parseFloat(actualWeightKg);

    if (isNaN(setId) || isNaN(reps) || isNaN(weight)) {
      setFeedback({
        type: "error",
        text: direction === "rtl" ? "يرجى إدخال قيم صحيحة للمجموعة والتكرار والوزن" : "Please provide valid numeric values.",
      });
      return;
    }

    setIsLoggingSet(true);
    try {
      await recordPerformance(parsedSessionId, {
        planExerciseSetId: setId,
        actualReps: reps,
        actualWeightKg: weight,
      });

      setFeedback({
        type: "success",
        text: direction === "rtl" ? "تم تسجيل أداء المجموعة بنجاح" : "Set performance recorded successfully.",
      });

      // Reload session to reflect updated performances
      await refreshSession();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record set performance";
      setFeedback({ type: "error", text: msg });
    } finally {
      setIsLoggingSet(false);
    }
  };

  const handleCompleteSession = async () => {
    setIsCompleting(true);
    setFeedback(null);
    try {
      await completeWorkoutSession(parsedSessionId, { notes: sessionNotes });
      setFeedback({
        type: "success",
        text: direction === "rtl" ? "تهانينا! تم إنهاء الجلسة بنجاح" : "Workout session completed successfully!",
      });
      router.push("/trainee/workouts/history");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to complete session";
      setFeedback({ type: "error", text: msg });
      setIsCompleting(false);
    }
  };

  const BackIcon = direction === "rtl" ? ArrowRight : ArrowLeft;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-3">
        <Spinner size="lg" className="text-[#D6A85F]" />
        <p className="text-xs text-[#929BA8]">
          {direction === "rtl" ? "جاري تحميل بيانات الجلسة التدريبية..." : "Loading active workout session..."}
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <Card className="border-[#343B46] bg-[#171B23] p-8 text-center space-y-4">
        <div className="text-sm text-red-400">
          {feedback?.text || (direction === "rtl" ? "الجلسة غير متوفرة أو تم إنهاؤها" : "Session not found.")}
        </div>
        <Link href="/trainee/workouts">
          <Button variant="outline" size="sm">
            {direction === "rtl" ? "العودة للتمارين" : "Back to Workouts"}
          </Button>
        </Link>
      </Card>
    );
  }

  const isCompleted = session.status === 1;

  return (
    <div className="space-y-6 text-start max-w-4xl">
      {/* Top Banner */}
      <div>
        <Link
          href="/trainee/workouts/history"
          className="inline-flex items-center gap-1.5 text-xs text-[#AEB7C2] hover:text-[#D6A85F] transition-colors mb-2"
        >
          <BackIcon className="w-3.5 h-3.5" />
          <span>{direction === "rtl" ? "سجل الجلسات السابقة" : "Workout Session History"}</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant={isCompleted ? "success" : "champagne"} size="sm" dot>
                {isCompleted
                  ? direction === "rtl"
                    ? "جلسة مكتملة"
                    : "Completed Session"
                  : direction === "rtl"
                  ? "جلسة نشطة حالياً"
                  : "Active Live Session"}
              </Badge>
              <span className="text-xs text-[#929BA8] font-mono">ID: #{session.id}</span>
            </div>
            <h1 className="text-2xl font-black text-[#E5E9EF] tracking-tight">
              {session.planDayName || "Workout Routine"}
            </h1>
            <p className="text-xs text-[#929BA8] mt-1 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#D6A85F]" />
              <span>Started: {new Date(session.startedAtUtc).toLocaleTimeString()}</span>
            </p>
          </div>

          {!isCompleted && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleCompleteSession}
              isLoading={isCompleting}
              leftIcon={<Flag className="w-3.5 h-3.5" />}
            >
              {direction === "rtl" ? "إنهاء الجلسة وحفظ التقرير" : "Finish & Complete Workout"}
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs animate-in fade-in duration-200 ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Logged Performances Table */}
      <Card className="border-[#343B46] bg-[#171B23]">
        <CardHeader>
          <CardTitle className="text-base text-[#E5E9EF] flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#D6A85F]" />
            <span>{direction === "rtl" ? "المجموعات المسجلة في الجلسة" : "Logged Sets & Performance"}</span>
          </CardTitle>
          <CardDescription className="text-xs text-[#929BA8]">
            {session.performances?.length || 0} {direction === "rtl" ? "مجموعات مسجلة فعلياً" : "sets logged for this workout."}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {!session.performances || session.performances.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#929BA8] border border-dashed border-[#343B46] rounded-xl">
              {direction === "rtl"
                ? "لم يتم تسجيل أي مجموعة حتى الآن. استخدم النموذج أدناه لتسجيل الوزن والتكرار لكل مجموعة."
                : "No sets logged yet. Record your actual repetitions and lifted weight below."}
            </div>
          ) : (
            <div className="space-y-2">
              {session.performances.map((perf, pIdx) => (
                <div
                  key={perf.id || pIdx}
                  className="p-3 rounded-xl bg-[#090B10] border border-[#343B46] flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-[#222833] text-[11px] font-bold text-[#D6A85F] flex items-center justify-center">
                      #{pIdx + 1}
                    </span>
                    <div>
                      <span className="font-semibold text-[#E5E9EF] block">
                        Set {perf.setNumber || pIdx + 1}
                      </span>
                      <span className="text-[10px] text-[#929BA8]">
                        Ref Set #{perf.planExerciseSetId}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-end">
                    <div>
                      <span className="text-[10px] text-[#929BA8] block">Weight</span>
                      <strong className="text-sm font-bold text-[#E5E9EF]">{perf.actualWeightKg} kg</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#929BA8] block">Reps</span>
                      <strong className="text-sm font-bold text-[#D6A85F]">{perf.actualReps}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Set Logger Form (if active) */}
      {!isCompleted && (
        <Card className="border-[#343B46] bg-[#171B23]">
          <CardHeader>
            <CardTitle className="text-base text-[#E5E9EF]">
              {direction === "rtl" ? "تسجيل أداء مجموعة جديدة" : "Record Next Set Performance"}
            </CardTitle>
            <CardDescription className="text-xs text-[#929BA8]">
              {direction === "rtl"
                ? "أدخل رقم المجموعة المبرمجة والوزن والتكرار الفعلي."
                : "Enter set reference number, actual weight achieved, and repetitions completed."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleRecordSet} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Input
                    label={direction === "rtl" ? "معرف المجموعة (Set ID)" : "Plan Exercise Set ID"}
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 1"
                    value={planExerciseSetId}
                    onChange={(e) => setPlanExerciseSetId(e.target.value)}
                    disabled={isLoggingSet}
                  />
                </div>

                <div>
                  <Input
                    label={direction === "rtl" ? "الوزن الفعلي (كجم)" : "Actual Weight (kg)"}
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    placeholder="50"
                    value={actualWeightKg}
                    onChange={(e) => setActualWeightKg(e.target.value)}
                    disabled={isLoggingSet}
                  />
                </div>

                <div>
                  <Input
                    label={direction === "rtl" ? "التكرار الفعلي (Reps)" : "Actual Repetitions"}
                    type="number"
                    min="0"
                    required
                    placeholder="10"
                    value={actualReps}
                    onChange={(e) => setActualReps(e.target.value)}
                    disabled={isLoggingSet}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-[#929BA8]">
                  {direction === "rtl" ? "يتم حفظ الأداء فوراً في قاعدة البيانات" : "Recorded sets are committed immediately."}
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isLoggingSet}
                  leftIcon={<Save className="w-3.5 h-3.5" />}
                >
                  {direction === "rtl" ? "حفظ المجموعة" : "Commit Set"}
                </Button>
              </div>
            </form>
          </CardContent>

          <CardFooter className="flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#343B46]/70 pt-4">
            <div className="flex-1">
              <Input
                placeholder={direction === "rtl" ? "ملاحظات إضافية عن الجلسة (اختياري)..." : "Session completion notes (e.g. RPE 8, felt strong)..."}
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                disabled={isCompleting}
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCompleteSession}
              isLoading={isCompleting}
              leftIcon={<Flag className="w-3.5 h-3.5 text-[#D6A85F]" />}
            >
              {direction === "rtl" ? "إنهاء الجلسة" : "Finish Workout"}
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
