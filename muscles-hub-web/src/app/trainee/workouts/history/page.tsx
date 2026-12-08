"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { History, Calendar, Clock, Dumbbell, ChevronRight, ChevronLeft, AlertCircle, Play } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { getWorkoutSessions } from "@/lib/api/trainee";
import { WorkoutSession } from "@/types/trainee";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export default function WorkoutHistoryPage() {
  const { direction } = useLanguage();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const data = await getWorkoutSessions();
        if (!active) return;
        setSessions(data || []);
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load session history";
        setErrorMessage(msg);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const Arrow = direction === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-6 text-start max-w-5xl">
      <div>
        <h1 className="text-2xl font-black text-[#E5E9EF] tracking-tight flex items-center gap-2">
          <History className="w-6 h-6 text-[#D6A85F]" />
          <span>{direction === "rtl" ? "سجل الجلسات التدريبية" : "Workout Sessions History"}</span>
        </h1>
        <p className="text-xs text-[#929BA8] mt-1">
          {direction === "rtl"
            ? "الأرشيف الزمني لجميع جلسات التدريب المنفذة، المجموعات المسجلة، وحالة الإنجاز."
            : "Complete log of past and active workout sessions, sets recorded, and completion timestamps."}
        </p>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-12 space-y-3">
          <Spinner size="lg" className="text-[#D6A85F]" />
          <p className="text-xs text-[#929BA8]">
            {direction === "rtl" ? "جاري تحميل سجل التدريب..." : "Loading workout logs..."}
          </p>
        </div>
      ) : sessions.length === 0 ? (
        <Card className="border-[#343B46] bg-[#171B23] p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] mx-auto">
            <History className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#E5E9EF]">
              {direction === "rtl" ? "لا توجد جلسات تدريبية مسجلة بعد" : "No Workout History Yet"}
            </h3>
            <p className="text-xs text-[#929BA8] max-w-md mx-auto leading-relaxed">
              {direction === "rtl"
                ? "ابدأ جلسة جديدة من جدول خطتك التدريبية، وسيتم تسجيل أداء كل مجموعة هنا."
                : "Start a workout from your assigned plan days. All completed sets and exercises will be stored here."}
            </p>
          </div>
          <Link href="/trainee/workouts">
            <Button variant="primary" size="sm" leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}>
              {direction === "rtl" ? "استعراض الخطط لبدء تمرين" : "View Plans to Start"}
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {sessions.map((sess) => {
            const isCompleted = sess.status === 1;
            return (
              <Card
                key={sess.id}
                className="border-[#343B46] bg-[#171B23] hover:border-[#D6A85F]/40 transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] shrink-0">
                    <Dumbbell className="w-5 h-5 -rotate-45" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#E5E9EF]">
                        {sess.planDayName || `Workout #${sess.id}`}
                      </h3>
                      <Badge variant={isCompleted ? "success" : "champagne"} size="sm" dot>
                        {isCompleted
                          ? direction === "rtl"
                            ? "مكتملة"
                            : "Completed"
                          : direction === "rtl"
                          ? "قيد التنفيذ"
                          : "In Progress"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[#929BA8]">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#AEB7C2]" />
                        {new Date(sess.startedAtUtc).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#AEB7C2]" />
                        {new Date(sess.startedAtUtc).toLocaleTimeString()}
                      </span>
                      <span>
                        {sess.performances?.length || 0} {direction === "rtl" ? "مجموعات" : "sets logged"}
                      </span>
                    </div>
                  </div>
                </div>

                <Link href={`/trainee/workouts/session/${sess.id}`}>
                  <Button variant="outline" size="sm" className="w-full sm:w-auto">
                    <span>
                      {isCompleted
                        ? direction === "rtl"
                          ? "استعراض الأداء"
                          : "View Log"
                        : direction === "rtl"
                        ? "متابعة الجلسة"
                        : "Resume Session"}
                    </span>
                    <Arrow className="w-3.5 h-3.5 text-[#D6A85F]" />
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
