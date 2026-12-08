"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  Users,
  Dumbbell,
  Apple,
  Scale,
  Calculator,
  PlusCircle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  FolderPlus,
  Inbox,
  AlertTriangle,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useLanguage } from "@/context/language-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  getCoachPlans,
  getExercises,
  getCoachSessions,
} from "@/lib/api/coach";
import {
  getCoachRequests,
  getCoachTrainees,
  AssignmentRequestItem,
  CoachTraineeRelationshipItem,
} from "@/lib/api/relationships";
import { CoachingPlan, WorkoutSession } from "@/types/trainee";
import { Exercise, AssignedTrainee } from "@/types/coach";

export default function CoachDashboardPage() {
  const { user } = useAuth();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  const [isLoading, setIsLoading] = useState(true);
  const [, startTransition] = useTransition();

  const [plans, setPlans] = useState<CoachingPlan[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [trainees, setTrainees] = useState<AssignedTrainee[]>([]);
  const [pendingRequests, setPendingRequests] = useState<AssignmentRequestItem[]>([]);
  const [activeAthletes, setActiveAthletes] = useState<CoachTraineeRelationshipItem[]>([]);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const coachId = user?.id ? Number(user.id) : 0;
        const [plansRes, exercisesRes, sessionsRes, requestsRes, traineesRes] = await Promise.allSettled([
          getCoachPlans(),
          getExercises(),
          getCoachSessions(),
          coachId ? getCoachRequests(coachId, "Pending") : Promise.resolve([]),
          coachId ? getCoachTrainees(coachId) : Promise.resolve([]),
        ]);

        const loadedPlans = plansRes.status === "fulfilled" ? plansRes.value : [];
        const loadedExercises = exercisesRes.status === "fulfilled" ? exercisesRes.value : [];
        const loadedSessions = sessionsRes.status === "fulfilled" ? sessionsRes.value : [];
        const loadedRequests = requestsRes.status === "fulfilled" ? requestsRes.value : [];
        const loadedActiveAthletes = traineesRes.status === "fulfilled" ? traineesRes.value : [];

        setPlans(loadedPlans);
        setExercises(loadedExercises);
        setSessions(loadedSessions);
        setPendingRequests(loadedRequests);
        setActiveAthletes(loadedActiveAthletes);

        // Derive assigned trainees from coaching plans
        const traineeMap = new Map<number, AssignedTrainee>();
        loadedPlans.forEach((p) => {
          if (!traineeMap.has(p.traineeId)) {
            traineeMap.set(p.traineeId, {
              traineeId: p.traineeId,
              traineeName: p.traineeName || `Athlete #${p.traineeId}`,
              plansCount: 1,
              activePlanId: p.status === 1 ? p.id : undefined,
              activePlanName: p.status === 1 ? p.name : undefined,
              hasConfirmedNutrition: false,
            });
          } else {
            const existing = traineeMap.get(p.traineeId)!;
            existing.plansCount += 1;
            if (p.status === 1) {
              existing.activePlanId = p.id;
              existing.activePlanName = p.name;
            }
          }
        });

        // Also add active athletes from relationships who may not yet have a plan
        loadedActiveAthletes.forEach((rel) => {
          if (!traineeMap.has(rel.traineeId)) {
            traineeMap.set(rel.traineeId, {
              traineeId: rel.traineeId,
              traineeName: rel.traineeName || `Athlete #${rel.traineeId}`,
              plansCount: 0,
              hasConfirmedNutrition: false,
            });
          }
        });

        setTrainees(Array.from(traineeMap.values()));
      } catch (err) {
        console.error("Failed to load coach dashboard:", err);
      } finally {
        setIsLoading(false);
      }
    }

    startTransition(() => {
      loadDashboardData();
    });
  }, [user]);

  const activePlansCount = plans.filter((p) => p.status === 1).length;
  const completedSessionsCount = sessions.filter((s) => s.status === 1).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-8 overflow-y-auto">
          {/* Welcome Banner */}
          <div className="rounded-2xl border border-[#343B46] bg-[#171B23] p-6 sm:p-8 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5 text-start">
              <div className="flex items-center gap-2">
                <Badge variant="champagne" size="sm" dot>
                  {isRtl ? "بوابة المدرب" : "Coach Command Center"}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {isRtl ? "الدور: مدرب معتمد" : "Role: Verified Coach"}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
                {isRtl ? `أهلاً بك، كابتن ${user?.fullName || ""}` : `Welcome Back, Coach ${user?.fullName || ""}`}
              </h1>
              <p className="text-sm text-[#929BA8] max-w-2xl leading-relaxed">
                {isRtl
                  ? "إدارة الرياضيين، وتصميم الخطط التدريبية والغذائية، ومتابعة تسجيلات التمارين وفحوصات InBody بدقة متناهية."
                  : "Manage assigned athletes, prescribe periodized workouts and nutrition targets, and review live session logs and InBody composition diagnostics."}
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-col gap-2.5 w-full sm:w-auto shrink-0">
              <Link href="/coach/workouts">
                <Button variant="primary" size="sm" className="w-full" leftIcon={<PlusCircle className="w-4 h-4" />}>
                  {isRtl ? "خطة تدريب جديدة" : "New Workout Plan"}
                </Button>
              </Link>
              <Link href="/coach/nutrition/assessments">
                <Button variant="secondary" size="sm" className="w-full" leftIcon={<Scale className="w-4 h-4" />}>
                  {isRtl ? "تسجيل فحص InBody" : "Record InBody Scan"}
                </Button>
              </Link>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p className="text-sm text-[#929BA8]">
                {isRtl ? "جاري تحميل بيانات لوحة المدرب..." : "Loading coach data from .NET 10 API..."}
              </p>
            </div>
          ) : (
            <>
              {/* Pending Athlete Requests Notification Banner */}
              {pendingRequests.length > 0 && (
                <div className="rounded-2xl border border-[#D6A85F]/50 bg-gradient-to-r from-[#D6A85F]/15 via-[#171B23] to-[#141820] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg shadow-black/40 animate-in fade-in duration-300">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#D6A85F]/20 border border-[#D6A85F]/40 flex items-center justify-center text-[#D6A85F] shrink-0">
                      <Inbox className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-[#E5E9EF] flex items-center gap-2">
                        <span>{isRtl ? "لديك طلبات تدريب واردة قيد الانتظار" : "Incoming Athlete Requests Awaiting Review"}</span>
                        <Badge variant="warning">{pendingRequests.length}</Badge>
                      </h3>
                      <p className="text-xs text-[#9FA8B6] mt-0.5">
                        {isRtl
                          ? `هناك ${pendingRequests.length} رياضي(اً) بانتظار موافقتك للانضمام إلى برنامجك التدريبي.`
                          : `You have ${pendingRequests.length} pending athlete request(s) waiting for acceptance.`}
                      </p>
                    </div>
                  </div>
                  <Link href="/coach/requests">
                    <Button variant="primary" size="sm" className="shrink-0 font-bold">
                      {isRtl ? "مراجعة الطلبات والقبول" : "Review & Accept Requests"}
                    </Button>
                  </Link>
                </div>
              )}

              {/* Quick KPI Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-[#171B23] border-[#343B46]">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-xs text-[#929BA8] flex items-center justify-between">
                      <span>{isRtl ? "الرياضيون المشتركون" : "Assigned Athletes"}</span>
                      <Users className="w-4 h-4 text-[#D6A85F]" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-[#E5E9EF]">
                        {Math.max(activeAthletes.length, trainees.length)}
                      </span>
                      <span className="text-xs text-[#9FA8B6]">/ 30</span>
                    </div>
                    <p className="text-[11px] text-[#AEB7C2] mt-1">
                      {isRtl ? "متدربين نشطين في النظام" : "Active athlete relationships"}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-[#171B23] border-[#343B46]">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-xs text-[#929BA8] flex items-center justify-between">
                      <span>{isRtl ? "الخطط التدريبية النشطة" : "Active Workout Plans"}</span>
                      <Dumbbell className="w-4 h-4 text-[#D6A85F]" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-2xl font-bold text-[#E5E9EF]">{activePlansCount}</div>
                    <p className="text-[11px] text-[#AEB7C2] mt-1">
                      {isRtl ? `من إجمالي ${plans.length} خطط تدريب` : `Out of ${plans.length} total plans`}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-[#171B23] border-[#343B46]">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-xs text-[#929BA8] flex items-center justify-between">
                      <span>{isRtl ? "الجلسات المكتملة للرياضيين" : "Logged Athlete Sessions"}</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-2xl font-bold text-[#E5E9EF]">{completedSessionsCount}</div>
                    <p className="text-[11px] text-[#AEB7C2] mt-1">
                      {isRtl ? "جلسات منجزة مسجلة" : "Completed workout logs"}
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-[#171B23] border-[#343B46]">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-xs text-[#929BA8] flex items-center justify-between">
                      <span>{isRtl ? "مكتبة التمارين" : "Exercise Library"}</span>
                      <FolderPlus className="w-4 h-4 text-[#D6A85F]" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="text-2xl font-bold text-[#E5E9EF]">{exercises.length}</div>
                    <p className="text-[11px] text-[#AEB7C2] mt-1">
                      {isRtl ? "تمريناً متاحاً للوصف" : "Available exercises"}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Grid 2-cols: Assigned Trainees & Recent Coaching Plans */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Assigned Trainees */}
                <Card className="bg-[#171B23] border-[#343B46]">
                  <CardHeader className="flex flex-row items-center justify-between p-5 border-b border-[#343B46]">
                    <div>
                      <CardTitle className="text-base text-[#E5E9EF] flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#D6A85F]" />
                        <span>{isRtl ? "الرياضيون المعينون" : "Assigned Trainees"}</span>
                      </CardTitle>
                      <CardDescription className="text-xs text-[#929BA8] mt-0.5">
                        {isRtl ? "الرياضيون المرتبطون بخططك التدريبية" : "Athletes linked to your coaching plans"}
                      </CardDescription>
                    </div>
                    <Link href="/coach/trainees">
                      <Button variant="ghost" size="sm" className="text-xs text-[#D6A85F] hover:text-[#E5E9EF]">
                        {isRtl ? "عرض الكل" : "View All"}
                        <Chevron className="w-3.5 h-3.5 ms-1" />
                      </Button>
                    </Link>
                  </CardHeader>
                  <CardContent className="p-5 space-y-3">
                    {trainees.length === 0 ? (
                      <div className="text-center py-8 space-y-2">
                        <Users className="w-8 h-8 text-[#929BA8] mx-auto opacity-50" />
                        <p className="text-xs text-[#929BA8]">
                          {isRtl
                            ? "لا يوجد رياضيون معينون حالياً. أنشئ خطة تدريب لربط متدرب."
                            : "No assigned trainees yet. Create a coaching plan to link a trainee."}
                        </p>
                        <Link href="/coach/workouts">
                          <Button variant="primary" size="sm" className="mt-2">
                            {isRtl ? "إنشاء خطة تدريب" : "Create Coaching Plan"}
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      trainees.slice(0, 5).map((t) => (
                        <div
                          key={t.traineeId}
                          className="flex items-center justify-between p-3 rounded-xl bg-[#222833]/60 border border-[#343B46] hover:border-[#D6A85F]/40 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#171B23] border border-[#343B46] flex items-center justify-center font-bold text-xs text-[#D6A85F]">
                              {t.traineeName.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="text-start">
                              <h4 className="text-sm font-semibold text-[#E5E9EF]">{t.traineeName}</h4>
                              <p className="text-[11px] text-[#929BA8]">
                                {t.activePlanName
                                  ? `${isRtl ? "الخطة:" : "Plan:"} ${t.activePlanName}`
                                  : isRtl
                                  ? `${t.plansCount} خطط تدريبية`
                                  : `${t.plansCount} Coaching Plans`}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Link href={`/coach/nutrition/assessments?traineeId=${t.traineeId}`}>
                              <Button variant="ghost" size="sm" className="px-2 py-1 text-[11px] text-[#D6A85F] hover:bg-[#171B23]">
                                <Scale className="w-3.5 h-3.5 me-1" />
                                {isRtl ? "فحص" : "Scan"}
                              </Button>
                            </Link>
                            <Link href={`/coach/nutrition/calculations?traineeId=${t.traineeId}`}>
                              <Button variant="ghost" size="sm" className="px-2 py-1 text-[11px] text-[#D6A85F] hover:bg-[#171B23]">
                                <Calculator className="w-3.5 h-3.5 me-1" />
                                {isRtl ? "سعرات" : "Macro"}
                              </Button>
                            </Link>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                {/* Coaching Plans Management */}
                <Card className="bg-[#171B23] border-[#343B46]">
                  <CardHeader className="flex flex-row items-center justify-between p-5 border-b border-[#343B46]">
                    <div>
                      <CardTitle className="text-base text-[#E5E9EF] flex items-center gap-2">
                        <Dumbbell className="w-4 h-4 text-[#D6A85F]" />
                        <span>{isRtl ? "الخطط التدريبية" : "Coaching Plans"}</span>
                      </CardTitle>
                      <CardDescription className="text-xs text-[#929BA8] mt-0.5">
                        {isRtl ? "إدارة وتفعيل برامج التدريب" : "Manage and activate training blocks"}
                      </CardDescription>
                    </div>
                    <Link href="/coach/workouts">
                      <Button variant="ghost" size="sm" className="text-xs text-[#D6A85F] hover:text-[#E5E9EF]">
                        {isRtl ? "إدارة الكل" : "Manage All"}
                        <Chevron className="w-3.5 h-3.5 ms-1" />
                      </Button>
                    </Link>
                  </CardHeader>
                  <CardContent className="p-5 space-y-3">
                    {plans.length === 0 ? (
                      <div className="text-center py-8 space-y-2">
                        <Dumbbell className="w-8 h-8 text-[#929BA8] mx-auto opacity-50" />
                        <p className="text-xs text-[#929BA8]">
                          {isRtl ? "لا توجد خطط تدريبية مسجلة بعد." : "No workout plans created yet."}
                        </p>
                        <Link href="/coach/workouts">
                          <Button variant="primary" size="sm" className="mt-2">
                            {isRtl ? "إنشاء أول خطة" : "Create First Plan"}
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      plans.slice(0, 5).map((p) => {
                        const statusBadge =
                          p.status === 1 ? (
                            <Badge variant="success" size="sm">
                              {isRtl ? "نشط" : "Active"}
                            </Badge>
                          ) : p.status === 0 ? (
                            <Badge variant="neutral" size="sm">
                              {isRtl ? "مسودة" : "Draft"}
                            </Badge>
                          ) : (
                            <Badge variant="danger" size="sm">
                              {isRtl ? "ملغي" : "Cancelled"}
                            </Badge>
                          );

                        return (
                          <div
                            key={p.id}
                            className="flex items-center justify-between p-3 rounded-xl bg-[#222833]/60 border border-[#343B46] hover:border-[#D6A85F]/40 transition-colors"
                          >
                            <div className="text-start">
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-semibold text-[#E5E9EF]">{p.name}</h4>
                                {statusBadge}
                              </div>
                              <p className="text-[11px] text-[#929BA8] mt-0.5">
                                {isRtl ? `الرياضي: ${p.traineeName}` : `Athlete: ${p.traineeName}`} • {p.daysCount} {isRtl ? "أيام" : "Days"}
                              </p>
                            </div>
                            <Link href={`/coach/workouts/${p.id}`}>
                              <Button variant="ghost" size="sm" className="px-2.5 py-1 text-xs text-[#D6A85F]">
                                {isRtl ? "تفاصيل" : "Details"}
                                <Chevron className="w-3.5 h-3.5 ms-1" />
                              </Button>
                            </Link>
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Quick Navigation Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link href="/coach/nutrition/assessments" className="block group">
                  <div className="p-5 rounded-2xl border border-[#343B46] bg-[#171B23] group-hover:border-[#D6A85F]/50 transition-all space-y-2 text-start">
                    <div className="w-10 h-10 rounded-xl bg-[#222833] flex items-center justify-center text-[#D6A85F]">
                      <Scale className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-[#E5E9EF] group-hover:text-[#D6A85F] transition-colors">
                      {isRtl ? "فحوصات InBody" : "InBody Assessments"}
                    </h3>
                    <p className="text-xs text-[#929BA8]">
                      {isRtl
                        ? "تسجيل ومتابعة قياسات كتلة العضلات ونسبة الدهون والماء لجميع الرياضيين."
                        : "Record and review body fat, muscle mass, BMI and BMR composition metrics."}
                    </p>
                  </div>
                </Link>

                <Link href="/coach/nutrition/calculations" className="block group">
                  <div className="p-5 rounded-2xl border border-[#343B46] bg-[#171B23] group-hover:border-[#D6A85F]/50 transition-all space-y-2 text-start">
                    <div className="w-10 h-10 rounded-xl bg-[#222833] flex items-center justify-center text-[#D6A85F]">
                      <Calculator className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-[#E5E9EF] group-hover:text-[#D6A85F] transition-colors">
                      {isRtl ? "حساب السعرات والماكروز" : "Nutrition Calculations"}
                    </h3>
                    <p className="text-xs text-[#929BA8]">
                      {isRtl
                        ? "احتساب TDEE، واعتماد الحسابات، وتجاوز الفحوصات القديمة بتفويض معتمد."
                        : "Calculate TDEE, apply goal adjustments, confirm calculations, and override stale scans."}
                    </p>
                  </div>
                </Link>

                <Link href="/coach/nutrition/plans" className="block group">
                  <div className="p-5 rounded-2xl border border-[#343B46] bg-[#171B23] group-hover:border-[#D6A85F]/50 transition-all space-y-2 text-start">
                    <div className="w-10 h-10 rounded-xl bg-[#222833] flex items-center justify-center text-[#D6A85F]">
                      <Apple className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-[#E5E9EF] group-hover:text-[#D6A85F] transition-colors">
                      {isRtl ? "الخطط الغذائية والوجبات" : "Nutrition Plans & Meals"}
                    </h3>
                    <p className="text-xs text-[#929BA8]">
                      {isRtl
                        ? "وصف الخطط الغذائية المتوافقة مع أهداف الرياضيين وإضافة وجبات مخصصة."
                        : "Create dietary plans, structured daily meals, and precise macronutrient breakdowns."}
                    </p>
                  </div>
                </Link>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
