"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  Dumbbell,
  Utensils,
  HeartPulse,
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  PlusCircle,
  AlertTriangle,
  Scale,
  Flame,
  PieChart,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useLanguage } from "@/context/language-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  getCoachingPlans,
  getWorkoutSessions,
  getProgressSummary,
  getInBodyAssessments,
  getNutritionPlans,
  getFoodIntakeMeals,
} from "@/lib/api/trainee";
import {
  CoachingPlan,
  WorkoutSession,
  ProgressSummary,
  InBodyAssessment,
  NutritionPlan,
  FoodIntakeMeal,
} from "@/types/trainee";

export default function TraineeDashboardPage() {
  const { user } = useAuth();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  const [isLoading, setIsLoading] = useState(true);
  const [, startTransition] = useTransition();

  // Data states
  const [activePlan, setActivePlan] = useState<CoachingPlan | null>(null);
  const [plansCount, setPlansCount] = useState<number>(0);
  const [recentSessions, setRecentSessions] = useState<WorkoutSession[]>([]);
  const [completedSessionsCount, setCompletedSessionsCount] = useState<number>(0);
  const [progressSummary, setProgressSummary] = useState<ProgressSummary | null>(null);
  const [latestAssessment, setLatestAssessment] = useState<InBodyAssessment | null>(null);
  const [isAssessmentStale, setIsAssessmentStale] = useState(false);
  const [activeNutritionPlan, setActiveNutritionPlan] = useState<NutritionPlan | null>(null);
  const [todayMeals, setTodayMeals] = useState<FoodIntakeMeal[]>([]);

  useEffect(() => {
    let mounted = true;

    async function loadDashboardData() {
      if (!user) return;
      setIsLoading(true);

      try {
        const results = await Promise.allSettled([
          getCoachingPlans(),
          getWorkoutSessions(),
          getProgressSummary(),
          getInBodyAssessments(user.id),
          getNutritionPlans(user.id),
          getFoodIntakeMeals(user.id),
        ]);

        if (!mounted) return;

        startTransition(() => {
          // 1. Coaching Plans
          if (results[0].status === "fulfilled" && Array.isArray(results[0].value)) {
            const plans = results[0].value;
            setPlansCount(plans.length);
            const active = plans.find((p) => p.status === 1) || plans[0] || null;
            setActivePlan(active);
          }

          // 2. Workout Sessions
          if (results[1].status === "fulfilled" && Array.isArray(results[1].value)) {
            const sessions = results[1].value;
            const completed = sessions.filter((s) => s.status === 1).length;
            setCompletedSessionsCount(completed);
            // Sort by startedAtUtc desc
            const sorted = [...sessions].sort(
              (a, b) => new Date(b.startedAtUtc).getTime() - new Date(a.startedAtUtc).getTime()
            );
            setRecentSessions(sorted.slice(0, 4));
          }

          // 3. Progress Summary
          if (results[2].status === "fulfilled" && results[2].value) {
            setProgressSummary(results[2].value);
          }

          // 4. InBody Assessments
          if (results[3].status === "fulfilled" && Array.isArray(results[3].value)) {
            const assessments = results[3].value;
            if (assessments.length > 0) {
              const sorted = [...assessments].sort(
                (a, b) => new Date(b.measuredAtUtc).getTime() - new Date(a.measuredAtUtc).getTime()
              );
              setLatestAssessment(sorted[0]);
              const stale = (Date.now() - new Date(sorted[0].measuredAtUtc).getTime()) / (1000 * 60 * 60 * 24) > 60;
              setIsAssessmentStale(stale);
            }
          }

          // 5. Nutrition Plans
          if (results[4].status === "fulfilled" && Array.isArray(results[4].value)) {
            const nutPlans = results[4].value;
            const valid = nutPlans.find((p) => p.isCurrentlyValid) || nutPlans[0] || null;
            setActiveNutritionPlan(valid);
          }

          // 6. Food Intake
          if (results[5].status === "fulfilled" && Array.isArray(results[5].value)) {
            const allMeals = results[5].value;
            const todayStr = new Date().toISOString().split("T")[0];
            const filteredToday = allMeals.filter((m) =>
              m.consumedAtUtc ? m.consumedAtUtc.startsWith(todayStr) : false
            );
            setTodayMeals(filteredToday.length > 0 ? filteredToday : allMeals.slice(0, 3));
          }

          setIsLoading(false);
        });
      } catch {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    loadDashboardData();

    return () => {
      mounted = false;
    };
  }, [user]);

  // Derived Intake Calculations for today
  const todayCaloriesConsumed = todayMeals.reduce((mealAcc, meal) => {
    return mealAcc + (meal.foods || []).reduce((fAcc, food) => fAcc + (food.calories || 0), 0);
  }, 0);

  const todayProteinConsumed = todayMeals.reduce((mealAcc, meal) => {
    return mealAcc + (meal.foods || []).reduce((fAcc, food) => fAcc + (food.proteinGrams || 0), 0);
  }, 0);

  const todayCarbsConsumed = todayMeals.reduce((mealAcc, meal) => {
    return mealAcc + (meal.foods || []).reduce((fAcc, food) => fAcc + (food.carbohydrateGrams || 0), 0);
  }, 0);

  const todayFatConsumed = todayMeals.reduce((mealAcc, meal) => {
    return mealAcc + (meal.foods || []).reduce((fAcc, food) => fAcc + (food.fatGrams || 0), 0);
  }, 0);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <Spinner size="lg" />
        <p className="text-sm text-[#929BA8]">
          {isRtl ? "جاري تحميل بيانات لوحة التحكم..." : "Loading athlete dashboard..."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#343B46] bg-gradient-to-br from-[#171B23] via-[#12161E] to-[#090B10] p-6 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="champagne" size="sm" dot>
                {isRtl ? "بوابة الرياضي المتكاملة" : "Athlete Dashboard"}
              </Badge>
              <Badge variant="neutral" size="sm">
                {isRtl ? "العضوية: متدرب رسمي" : "Role: Trainee"}
              </Badge>
              {activePlan && (
                <Badge variant="success" size="sm">
                  {isRtl ? "خطة تدريبية نشطة" : "Active Workout Plan"}
                </Badge>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
              {isRtl ? "مرحباً بك،" : "Welcome back,"}{" "}
              <span className="text-[#D6A85F]">{user?.fullName || "Athlete"}</span>
            </h1>

            <p className="text-xs sm:text-sm text-[#929BA8] max-w-xl">
              {isRtl
                ? "تابع جدول تدريباتك اليومي، وسجل أداءك في الجلسات، واستعرض استهلاكك من السعرات والماكروز وفق الخطة المعتمدة."
                : "Track your scheduled workouts, record your live exercise performances, and monitor your nutrition and macronutrient targets."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link href="/trainee/nutrition/intake">
              <Button variant="secondary" size="sm" leftIcon={<PlusCircle className="w-4 h-4 text-[#D6A85F]" />}>
                {isRtl ? "تسجيل وجبة" : "Log Food"}
              </Button>
            </Link>
            <Link href="/trainee/workouts">
              <Button variant="primary" size="sm" rightIcon={<Arrow className="w-4 h-4" />}>
                {isRtl ? "بدء التدريب" : "Start Workout"}
              </Button>
            </Link>
          </div>
        </div>

        {/* Subtle decorative glow */}
        <div className="absolute top-0 end-0 -mt-8 -me-8 w-48 h-48 bg-[#D6A85F]/5 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Completed Sessions */}
        <Card className="border-[#343B46] bg-[#171B23]">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[#929BA8] uppercase tracking-wider">
                {isRtl ? "الجلسات المكتملة" : "Completed Sessions"}
              </p>
              <h3 className="text-2xl font-black text-[#E5E9EF] mt-1">
                {progressSummary?.totalSessionsCompleted ?? completedSessionsCount}
              </h3>
              <p className="text-[11px] text-[#AEB7C2] mt-0.5">
                {isRtl ? "إجمالي التمارين المسجلة" : "Total logged workouts"}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F]">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Metric 2: Active Workout Plan */}
        <Card className="border-[#343B46] bg-[#171B23]">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="truncate me-2">
              <p className="text-xs font-semibold text-[#929BA8] uppercase tracking-wider truncate">
                {isRtl ? "الخطة التدريبية" : "Workout Plan"}
              </p>
              <h3 className="text-base font-bold text-[#E5E9EF] mt-1 truncate">
                {activePlan ? activePlan.name : isRtl ? "لا توجد خطة نشطة" : "None assigned"}
              </h3>
              <p className="text-[11px] text-[#AEB7C2] mt-0.5 truncate">
                {activePlan ? `${activePlan.daysCount} ${isRtl ? "أيام تدريبية" : "training days"}` : `${plansCount} ${isRtl ? "خطط متاحة" : "total plans"}`}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] shrink-0">
              <Dumbbell className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Metric 3: Active Target Calories */}
        <Card className="border-[#343B46] bg-[#171B23]">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[#929BA8] uppercase tracking-wider">
                {isRtl ? "الهدف اليومي للسعرات" : "Daily Target Calories"}
              </p>
              <h3 className="text-2xl font-black text-[#E5E9EF] mt-1">
                {activeNutritionPlan ? `${activeNutritionPlan.targetCalories.toLocaleString()}` : "—"}
                <span className="text-xs font-normal text-[#929BA8] ms-1">kcal</span>
              </h3>
              <p className="text-[11px] text-[#AEB7C2] mt-0.5">
                {activeNutritionPlan ? `${activeNutritionPlan.proteinGrams}g Protein` : isRtl ? "بانتظار اعتماد الخطة" : "No active nutrition plan"}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F]">
              <Flame className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Metric 4: Latest Weight */}
        <Card className="border-[#343B46] bg-[#171B23]">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[#929BA8] uppercase tracking-wider">
                {isRtl ? "آخر وزن مسجل" : "Latest Weight"}
              </p>
              <h3 className="text-2xl font-black text-[#E5E9EF] mt-1">
                {latestAssessment ? `${latestAssessment.weightKg}` : "—"}
                <span className="text-xs font-normal text-[#929BA8] ms-1">kg</span>
              </h3>
              <p className="text-[11px] text-[#AEB7C2] mt-0.5">
                {latestAssessment?.bodyFatPercentage ? `${latestAssessment.bodyFatPercentage}% ${isRtl ? "دهون" : "fat"}` : isRtl ? "فحص InBody" : "InBody measurement"}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F]">
              <Scale className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main 2-Column Split: Workouts & Nutrition */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols on lg): Workouts & Sessions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Current Assigned Workout Plan */}
          <Card className="border-[#343B46] bg-[#171B23]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#343B46]/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#222833] text-[#D6A85F]">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-[#E5E9EF]">
                    {isRtl ? "الخطة التدريبية المعتمدة" : "Current Workout Plan"}
                  </CardTitle>
                  <CardDescription className="text-xs text-[#929BA8]">
                    {isRtl ? "الجدول التدريبي المخصص لك من المدرب" : "Prescribed routine and scheduled training days"}
                  </CardDescription>
                </div>
              </div>
              <Link href="/trainee/workouts">
                <Button variant="ghost" size="sm" className="text-xs text-[#D6A85F] hover:text-[#E5E9EF]">
                  {isRtl ? "عرض الخطط" : "View Plans"}
                  <Chevron className="w-3.5 h-3.5 ms-1" />
                </Button>
              </Link>
            </CardHeader>

            <CardContent className="pt-5 space-y-4">
              {activePlan ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#090B10] border border-[#343B46] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-[#E5E9EF]">{activePlan.name}</span>
                        <Badge variant="success" size="sm">
                          {activePlan.status === 1 ? (isRtl ? "نشطة" : "Active") : (isRtl ? "مسودة" : "Draft")}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#929BA8]">
                        {isRtl ? "المدرب المشرف:" : "Coach:"}{" "}
                        <span className="text-[#AEB7C2] font-medium">{activePlan.coachName || "Coach"}</span>
                      </p>
                      <div className="flex items-center gap-4 text-xs text-[#929BA8] pt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#D6A85F]" />
                          {activePlan.startDate} → {activePlan.endDate}
                        </span>
                        <span>•</span>
                        <span>{activePlan.daysCount} {isRtl ? "أيام تدريبية" : "Days configured"}</span>
                      </div>
                    </div>

                    <Link href={`/trainee/workouts/${activePlan.id}`}>
                      <Button variant="primary" size="sm" rightIcon={<Arrow className="w-3.5 h-3.5" />}>
                        {isRtl ? "بدء جدول اليوم" : "Start Today's Day"}
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 px-4 rounded-xl border border-dashed border-[#343B46] bg-[#090B10]/50 space-y-3">
                  <Dumbbell className="w-8 h-8 text-[#929BA8] mx-auto opacity-50" />
                  <div className="text-sm font-semibold text-[#E5E9EF]">
                    {isRtl ? "لا توجد خطة تدريبية نشطة حالياً" : "No active workout plan assigned"}
                  </div>
                  <p className="text-xs text-[#929BA8] max-w-sm mx-auto">
                    {isRtl
                      ? "سيقوم مدربك بإعداد جدولك التدريبي وتعيين التمارين والمجموعات المستهدفة قريباً."
                      : "Your coach will assign a customized workout split and target reps/weights for you soon."}
                  </p>
                  <Link href="/trainee/workouts">
                    <Button variant="secondary" size="sm">
                      {isRtl ? "استعراض أرشيف الخطط" : "Browse Plan Archive"}
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Workout Sessions */}
          <Card className="border-[#343B46] bg-[#171B23]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#343B46]/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#222833] text-[#D6A85F]">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-[#E5E9EF]">
                    {isRtl ? "سجل الجلسات الأخيرة" : "Recent Workout Sessions"}
                  </CardTitle>
                  <CardDescription className="text-xs text-[#929BA8]">
                    {isRtl ? "آخر الجلسات الرياضية المسجلة وتفاصيل أدائها" : "Latest executed sessions and performance logs"}
                  </CardDescription>
                </div>
              </div>
              <Link href="/trainee/workouts/history">
                <Button variant="ghost" size="sm" className="text-xs text-[#D6A85F] hover:text-[#E5E9EF]">
                  {isRtl ? "السجل الكامل" : "Full History"}
                  <Chevron className="w-3.5 h-3.5 ms-1" />
                </Button>
              </Link>
            </CardHeader>

            <CardContent className="pt-4">
              {recentSessions.length > 0 ? (
                <div className="divide-y divide-[#343B46]/40">
                  {recentSessions.map((session) => {
                    const isCompleted = session.status === 1;
                    const isInProgress = session.status === 0;

                    return (
                      <div
                        key={session.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-start hover:bg-[#222833]/30 px-2 rounded-lg transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#E5E9EF]">
                              {session.planDayName || `${isRtl ? "جلسة رقم" : "Session #"} ${session.id}`}
                            </span>
                            <Badge variant={isCompleted ? "success" : isInProgress ? "champagne" : "neutral"} size="sm">
                              {isCompleted ? (isRtl ? "مكتملة" : "Completed") : isInProgress ? (isRtl ? "قيد التنفيذ" : "In Progress") : (isRtl ? "متوقفة" : "Abandoned")}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-[#929BA8]">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#D6A85F]" />
                              {new Date(session.startedAtUtc).toLocaleDateString(isRtl ? "ar-EG" : "en-US", {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <span>•</span>
                            <span>
                              {session.performances?.length || 0} {isRtl ? "مجموعات مسجلة" : "Sets recorded"}
                            </span>
                          </div>
                        </div>

                        <Link href={`/trainee/workouts/session/${session.id}`}>
                          <Button variant="secondary" size="sm" className="text-xs">
                            {isInProgress ? (isRtl ? "متابعة الجلسة" : "Resume Session") : (isRtl ? "عرض الأداء" : "View Logs")}
                          </Button>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 px-4 rounded-xl border border-dashed border-[#343B46] bg-[#090B10]/50 space-y-2">
                  <Activity className="w-7 h-7 text-[#929BA8] mx-auto opacity-50" />
                  <p className="text-xs text-[#929BA8]">
                    {isRtl ? "لم تسجل أي جلسات تمرين حتى الآن." : "No workout sessions recorded yet."}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column (1 Col on lg): Nutrition & Body Metrics */}
        <div className="space-y-6">
          {/* Nutrition Target & Macros */}
          <Card className="border-[#343B46] bg-[#171B23]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#343B46]/60">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-[#222833] text-[#D6A85F]">
                  <Utensils className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-[#E5E9EF]">
                    {isRtl ? "الخطة الغذائية والماكروز" : "Nutrition Targets"}
                  </CardTitle>
                  <CardDescription className="text-xs text-[#929BA8]">
                    {isRtl ? "الأهداف المعتمدة رسميًا" : "Prescribed daily macros"}
                  </CardDescription>
                </div>
              </div>
              <Link href="/trainee/nutrition/plans">
                <Chevron className="w-4 h-4 text-[#929BA8] hover:text-[#E5E9EF]" />
              </Link>
            </CardHeader>

            <CardContent className="pt-4 space-y-4">
              {activeNutritionPlan ? (
                <div className="space-y-4">
                  <div className="text-center p-4 rounded-xl bg-[#090B10] border border-[#343B46]">
                    <div className="text-xs text-[#929BA8] uppercase font-semibold tracking-wider">
                      {isRtl ? "السعرات المستهدفة يومياً" : "Daily Caloric Target"}
                    </div>
                    <div className="text-3xl font-black text-[#D6A85F] mt-1">
                      {activeNutritionPlan.targetCalories.toLocaleString()}
                      <span className="text-xs font-normal text-[#929BA8] ms-1">kcal</span>
                    </div>
                    <div className="text-[11px] text-[#AEB7C2] mt-1">
                      {isRtl ? "صالحة حتى:" : "Valid until:"} {activeNutritionPlan.endDate || (isRtl ? "مستمرة" : "Ongoing")}
                    </div>
                  </div>

                  {/* Macros Breakdown */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-lg bg-[#090B10] border border-[#343B46]">
                      <div className="text-[10px] text-[#929BA8] font-bold uppercase">{isRtl ? "بروتين" : "Protein"}</div>
                      <div className="text-sm font-bold text-[#E5E9EF] mt-0.5">{activeNutritionPlan.proteinGrams}g</div>
                      <div className="text-[10px] text-[#D6A85F]">
                        {Math.round((activeNutritionPlan.proteinGrams * 4 / activeNutritionPlan.targetCalories) * 100)}%
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#090B10] border border-[#343B46]">
                      <div className="text-[10px] text-[#929BA8] font-bold uppercase">{isRtl ? "كارب" : "Carbs"}</div>
                      <div className="text-sm font-bold text-[#E5E9EF] mt-0.5">{activeNutritionPlan.carbohydrateGrams}g</div>
                      <div className="text-[10px] text-[#D6A85F]">
                        {Math.round((activeNutritionPlan.carbohydrateGrams * 4 / activeNutritionPlan.targetCalories) * 100)}%
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#090B10] border border-[#343B46]">
                      <div className="text-[10px] text-[#929BA8] font-bold uppercase">{isRtl ? "دهون" : "Fat"}</div>
                      <div className="text-sm font-bold text-[#E5E9EF] mt-0.5">{activeNutritionPlan.fatGrams}g</div>
                      <div className="text-[10px] text-[#D6A85F]">
                        {Math.round((activeNutritionPlan.fatGrams * 9 / activeNutritionPlan.targetCalories) * 100)}%
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 px-4 rounded-xl border border-dashed border-[#343B46] bg-[#090B10]/50 space-y-2">
                  <PieChart className="w-7 h-7 text-[#929BA8] mx-auto opacity-50" />
                  <p className="text-xs text-[#929BA8]">
                    {isRtl ? "لم يقم مدربك بإسناد خطة غذائية بعد." : "No active nutrition plan assigned by coach."}
                  </p>
                  <Link href="/trainee/nutrition/plans">
                    <Button variant="secondary" size="sm" className="text-xs">
                      {isRtl ? "عرض الخطط المقررة" : "View Nutrition Plans"}
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Today's Food Intake Summary */}
          <Card className="border-[#343B46] bg-[#171B23]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#343B46]/60">
              <div>
                <CardTitle className="text-base font-bold text-[#E5E9EF]">
                  {isRtl ? "استهلاك اليوم الفعلي" : "Today's Intake"}
                </CardTitle>
                <CardDescription className="text-xs text-[#929BA8]">
                  {isRtl ? "الوجبات المسجلة اليوم وسعراتها" : "Actual consumed meals and calories"}
                </CardDescription>
              </div>
              <Link href="/trainee/nutrition/intake">
                <Button variant="ghost" size="sm" className="text-xs text-[#D6A85F] hover:text-[#E5E9EF]">
                  {isRtl ? "سجل الوجبات" : "Open Log"}
                  <Chevron className="w-3.5 h-3.5 ms-1" />
                </Button>
              </Link>
            </CardHeader>

            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#090B10] border border-[#343B46]">
                <span className="text-xs text-[#929BA8] font-semibold">{isRtl ? "مجموع السعرات المستهلكة:" : "Consumed Calories:"}</span>
                <span className="text-sm font-black text-[#D6A85F]">
                  {todayCaloriesConsumed.toLocaleString()} kcal
                </span>
              </div>

              {/* Today's Consumed Macros */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-1.5 rounded bg-[#090B10] border border-[#343B46]">
                  <span className="text-[10px] text-[#929BA8] block">{isRtl ? "بروتين" : "Protein"}</span>
                  <span className="font-bold text-[#E5E9EF]">{todayProteinConsumed}g</span>
                </div>
                <div className="p-1.5 rounded bg-[#090B10] border border-[#343B46]">
                  <span className="text-[10px] text-[#929BA8] block">{isRtl ? "كارب" : "Carbs"}</span>
                  <span className="font-bold text-[#E5E9EF]">{todayCarbsConsumed}g</span>
                </div>
                <div className="p-1.5 rounded bg-[#090B10] border border-[#343B46]">
                  <span className="text-[10px] text-[#929BA8] block">{isRtl ? "دهون" : "Fat"}</span>
                  <span className="font-bold text-[#E5E9EF]">{todayFatConsumed}g</span>
                </div>
              </div>

              {todayMeals.length > 0 ? (
                <div className="space-y-2">
                  {todayMeals.slice(0, 3).map((meal) => {
                    const cals = (meal.foods || []).reduce((acc, f) => acc + (f.calories || 0), 0);
                    return (
                      <div
                        key={meal.id}
                        className="p-2.5 rounded-lg bg-[#222833]/40 border border-[#343B46]/60 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-bold text-[#E5E9EF]">{meal.mealNameSnapshot}</div>
                          <div className="text-[11px] text-[#929BA8]">
                            {meal.foods?.length || 0} {isRtl ? "أصناف" : "items"}
                          </div>
                        </div>
                        <span className="font-semibold text-[#AEB7C2]">{cals} kcal</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-4 text-xs text-[#929BA8]">
                  {isRtl ? "لم تسجل أي وجبة اليوم بعد." : "No meals logged today yet."}
                </div>
              )}

              <Link href="/trainee/nutrition/intake" className="block pt-1">
                <Button variant="secondary" size="sm" className="w-full text-xs" leftIcon={<PlusCircle className="w-3.5 h-3.5 text-[#D6A85F]" />}>
                  {isRtl ? "تسجيل وجبة جديدة" : "+ Log Meal"}
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Latest InBody Assessment */}
          <Card className="border-[#343B46] bg-[#171B23]">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[#343B46]/60">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-[#222833] text-[#D6A85F]">
                  <HeartPulse className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-[#E5E9EF]">
                    {isRtl ? "آخر فحص InBody" : "Latest InBody"}
                  </CardTitle>
                  <CardDescription className="text-xs text-[#929BA8]">
                    {latestAssessment
                      ? new Date(latestAssessment.measuredAtUtc).toLocaleDateString(isRtl ? "ar-EG" : "en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                      : isRtl
                      ? "لا يوجد فحص مسجل"
                      : "No record"}
                  </CardDescription>
                </div>
              </div>
              <Link href="/trainee/nutrition/assessments">
                <Chevron className="w-4 h-4 text-[#929BA8] hover:text-[#E5E9EF]" />
              </Link>
            </CardHeader>

            <CardContent className="pt-4 space-y-3">
              {latestAssessment ? (
                <div className="space-y-3">
                  {isAssessmentStale && (
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-amber-300 text-xs">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        {isRtl
                          ? "تنبيه: مضى أكثر من 60 يوماً على هذا الفحص. يُنصح بإجراء فحص InBody جديد لتحديث الحسابات بدقة."
                          : "Notice: Assessment is over 60 days old. A new scan is recommended for updated calculations."}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-start">
                    <div className="p-2 rounded-lg bg-[#090B10] border border-[#343B46]">
                      <span className="text-[10px] text-[#929BA8] uppercase">{isRtl ? "الكتلة العضلية" : "Muscle Mass"}</span>
                      <div className="text-sm font-bold text-[#E5E9EF]">
                        {latestAssessment.skeletalMuscleMassKg ? `${latestAssessment.skeletalMuscleMassKg} kg` : "—"}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#090B10] border border-[#343B46]">
                      <span className="text-[10px] text-[#929BA8] uppercase">{isRtl ? "نسبة الدهون" : "Body Fat"}</span>
                      <div className="text-sm font-bold text-[#E5E9EF]">
                        {latestAssessment.bodyFatPercentage ? `${latestAssessment.bodyFatPercentage}%` : "—"}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#090B10] border border-[#343B46]">
                      <span className="text-[10px] text-[#929BA8] uppercase">{isRtl ? "مؤشر الكتلة BMI" : "BMI"}</span>
                      <div className="text-sm font-bold text-[#E5E9EF]">
                        {latestAssessment.bmi ? latestAssessment.bmi : "—"}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#090B10] border border-[#343B46]">
                      <span className="text-[10px] text-[#929BA8] uppercase">{isRtl ? "الأيض BMR" : "BMR"}</span>
                      <div className="text-sm font-bold text-[#E5E9EF]">
                        {latestAssessment.deviceReportedBmrKcal ? `${latestAssessment.deviceReportedBmrKcal} kcal` : "—"}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-xs text-[#929BA8] space-y-2">
                  <p>{isRtl ? "لم يسجل مدربك أي فحص InBody بعد." : "No InBody assessment recorded by coach."}</p>
                  <Link href="/trainee/nutrition/assessments">
                    <Button variant="secondary" size="sm" className="text-xs">
                      {isRtl ? "عرض سجل الفحوصات" : "View Assessments"}
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
