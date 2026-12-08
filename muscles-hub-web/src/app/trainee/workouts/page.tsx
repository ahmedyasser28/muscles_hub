"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Dumbbell, Calendar, User, ChevronRight, ChevronLeft, AlertCircle } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { getCoachingPlans } from "@/lib/api/trainee";
import { CoachingPlan } from "@/types/trainee";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export default function TraineeWorkoutsPage() {
  const { direction } = useLanguage();
  const [plans, setPlans] = useState<CoachingPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const data = await getCoachingPlans();
        if (!active) return;
        setPlans(data || []);
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load assigned workout plans";
        setErrorMessage(msg);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const getStatusBadge = (status: number) => {
    switch (status) {
      case 1:
        return <Badge variant="champagne" dot>{direction === "rtl" ? "نشط حالياً" : "Active"}</Badge>;
      case 2:
        return <Badge variant="success" dot>{direction === "rtl" ? "مكتمل" : "Completed"}</Badge>;
      case 3:
        return <Badge variant="danger" dot>{direction === "rtl" ? "ملغى" : "Cancelled"}</Badge>;
      default:
        return <Badge variant="neutral">{direction === "rtl" ? "مسودة" : "Draft"}</Badge>;
    }
  };

  const Arrow = direction === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-6 text-start max-w-5xl">
      <div>
        <h1 className="text-2xl font-black text-[#E5E9EF] tracking-tight flex items-center gap-2">
          <Dumbbell className="w-6 h-6 text-[#D6A85F]" />
          <span>{direction === "rtl" ? "الخطط التدريبية المسندة" : "Assigned Workout Plans"}</span>
        </h1>
        <p className="text-xs text-[#929BA8] mt-1">
          {direction === "rtl"
            ? "الخطط الرياضية المبرمجة من قِبل مدربك الشخصي مقسمة حسب أيام الأسبوع والتمارين."
            : "Periodized resistance training programs designed by your assigned coach."}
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
            {direction === "rtl" ? "جاري تحميل الخطط التدريبية..." : "Loading assigned training programs..."}
          </p>
        </div>
      ) : plans.length === 0 ? (
        /* Empty State */
        <Card className="border-[#343B46] bg-[#171B23] p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] mx-auto">
            <Dumbbell className="w-7 h-7 -rotate-45" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#E5E9EF]">
              {direction === "rtl" ? "لا توجد خطط تدريبية نشطة حالياً" : "No Workout Plans Assigned Yet"}
            </h3>
            <p className="text-xs text-[#929BA8] max-w-md mx-auto leading-relaxed">
              {direction === "rtl"
                ? "سيقوم مدربك بإنشاء وتفعيل خطتك التدريبية، وستظهر جداول الأيام والتمارين هنا فور إسنادها."
                : "Your coach will design and activate your training schedule. Daily exercises and set targets will appear here once assigned."}
            </p>
          </div>
        </Card>
      ) : (
        /* Plan Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {plans.map((plan) => (
            <Card
              key={plan.id}
              className="border-[#343B46] bg-[#171B23] hover:border-[#D6A85F]/50 transition-all duration-200 flex flex-col justify-between"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base text-[#E5E9EF]">
                    {plan.name}
                  </CardTitle>
                  {getStatusBadge(plan.status)}
                </div>
                {plan.description && (
                  <CardDescription className="text-xs text-[#929BA8] line-clamp-2">
                    {plan.description}
                  </CardDescription>
                )}
              </CardHeader>

              <CardContent className="space-y-2 text-xs text-[#AEB7C2] py-2">
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-[#D6A85F]" />
                  <span>
                    {direction === "rtl" ? "المدرب:" : "Coach:"}{" "}
                    <strong className="text-[#E5E9EF]">{plan.coachName || "Head Coach"}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#D6A85F]" />
                  <span>
                    {plan.startDate} {direction === "rtl" ? "إلى" : "to"} {plan.endDate}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Dumbbell className="w-3.5 h-3.5 text-[#D6A85F]" />
                  <span>
                    {plan.daysCount} {direction === "rtl" ? "أيام تدريبية مبرمجة" : "training days programmed"}
                  </span>
                </div>
              </CardContent>

              <CardFooter className="pt-3 border-t border-[#343B46]/70">
                <Link href={`/trainee/workouts/${plan.id}`} className="w-full">
                  <Button variant="outline" size="sm" className="w-full justify-between">
                    <span>{direction === "rtl" ? "استعراض الأيام والتمارين" : "View Program Schedule"}</span>
                    <Arrow className="w-4 h-4 text-[#D6A85F]" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
