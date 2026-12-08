"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  Users,
  Dumbbell,
  Apple,
  Scale,
  Calculator,
  ChevronRight,
  ChevronLeft,
  Search,
  UtensilsCrossed,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import {
  getCoachPlans,
  getTraineeProfile,
  getTraineeAssessments,
  getTraineeCalculations,
  getTraineeNutritionPlans,
  getTraineeFoodIntake,
} from "@/lib/api/coach";
import { getCoachTrainees, CoachTraineeRelationshipItem } from "@/lib/api/relationships";
import { CoachingPlan, TraineeProfile, InBodyAssessment, NutritionCalculation, NutritionPlan, FoodIntakeMeal } from "@/types/trainee";
import { AssignedTrainee } from "@/types/coach";

export default function CoachTraineesPage() {
  const { direction } = useLanguage();
  const { user } = useAuth();
  const isRtl = direction === "rtl";
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  const [isLoading, setIsLoading] = useState(true);
  const [, startTransition] = useTransition();

  const [trainees, setTrainees] = useState<AssignedTrainee[]>([]);
  const [activeRelationships, setActiveRelationships] = useState<CoachTraineeRelationshipItem[]>([]);
  const [plans, setPlans] = useState<CoachingPlan[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTraineeId, setSelectedTraineeId] = useState<number | null>(null);

  // Selected trainee details
  const [traineeProfile, setTraineeProfile] = useState<TraineeProfile | null>(null);
  const [assessments, setAssessments] = useState<InBodyAssessment[]>([]);
  const [calculations, setCalculations] = useState<NutritionCalculation[]>([]);
  const [, setNutritionPlans] = useState<NutritionPlan[]>([]);
  const [foodIntake, setFoodIntake] = useState<FoodIntakeMeal[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    async function loadTrainees() {
      try {
        const loadedPlans = await getCoachPlans().catch(() => [] as CoachingPlan[]);
        setPlans(loadedPlans);

        const map = new Map<number, AssignedTrainee>();
        loadedPlans.forEach((p) => {
          if (!map.has(p.traineeId)) {
            map.set(p.traineeId, {
              traineeId: p.traineeId,
              traineeName: p.traineeName || `Athlete #${p.traineeId}`,
              plansCount: 1,
              activePlanId: p.status === 1 ? p.id : undefined,
              activePlanName: p.status === 1 ? p.name : undefined,
              hasConfirmedNutrition: false,
            });
          } else {
            const item = map.get(p.traineeId)!;
            item.plansCount += 1;
            if (p.status === 1) {
              item.activePlanId = p.id;
              item.activePlanName = p.name;
            }
          }
        });

        if (user?.id) {
          try {
            const rels = await getCoachTrainees(user.id);
            setActiveRelationships(rels);
            rels.forEach((r) => {
              if (!map.has(r.traineeId)) {
                map.set(r.traineeId, {
                  traineeId: r.traineeId,
                  traineeName: r.traineeName,
                  plansCount: 0,
                  hasConfirmedNutrition: false,
                });
              }
            });
          } catch (e) {
            console.error("Failed to load active coach relationships:", e);
          }
        }

        const traineeList = Array.from(map.values());
        setTrainees(traineeList);
        if (traineeList.length > 0 && !selectedTraineeId) {
          setSelectedTraineeId(traineeList[0].traineeId);
        }
      } catch (err) {
        console.error("Failed to load coach trainees:", err);
      } finally {
        setIsLoading(false);
      }
    }

    startTransition(() => {
      loadTrainees();
    });
  }, [user?.id]);

  // When selected trainee changes, load their details
  useEffect(() => {
    if (!selectedTraineeId) return;

    async function loadDetails() {
      setLoadingDetails(true);
      try {
        const [profileRes, assessRes, calcRes, plansRes, intakeRes] =
          await Promise.allSettled([
            getTraineeProfile(selectedTraineeId!),
            getTraineeAssessments(selectedTraineeId!),
            getTraineeCalculations(selectedTraineeId!),
            getTraineeNutritionPlans(selectedTraineeId!),
            getTraineeFoodIntake(selectedTraineeId!),
          ]);

        setTraineeProfile(profileRes.status === "fulfilled" ? profileRes.value : null);
        setAssessments(assessRes.status === "fulfilled" ? assessRes.value : []);
        setCalculations(calcRes.status === "fulfilled" ? calcRes.value : []);
        setNutritionPlans(plansRes.status === "fulfilled" ? plansRes.value : []);
        setFoodIntake(intakeRes.status === "fulfilled" ? intakeRes.value : []);
      } catch (err) {
        console.error("Error loading trainee details:", err);
      } finally {
        setLoadingDetails(false);
      }
    }

    startTransition(() => {
      loadDetails();
    });
  }, [selectedTraineeId]);

  const filteredTrainees = trainees.filter(
    (t) =>
      t.traineeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.traineeId.toString().includes(searchQuery)
  );

  const selectedTrainee = trainees.find((t) => t.traineeId === selectedTraineeId);
  const traineeWorkoutPlans = plans.filter((p) => p.traineeId === selectedTraineeId);

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#343B46]">
            <div className="space-y-1 text-start">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="champagne" size="sm">
                  {isRtl ? "إدارة المتدربين" : "Trainee Management"}
                </Badge>
                <Badge variant={activeRelationships.length >= 30 ? "danger" : "champagne"} size="sm">
                  {isRtl ? `السعة: ${activeRelationships.length} / 30 رياضي` : `Capacity: ${activeRelationships.length} / 30 Athletes`}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {isRtl ? `${trainees.length} متدرب مسجل` : `${trainees.length} Enrolled Athletes`}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
                {isRtl ? "الرياضيون المشتركون" : "Assigned Athletes"}
              </h1>
              <p className="text-sm text-[#929BA8]">
                {isRtl
                  ? "مراجعة ملفات الرياضيين المشتركين معك، وتقارير أدائهم، وسجلاتهم الغذائية وفق صلاحيات المدرب."
                  : "View assigned athletes linked to your coaching plans, inspect biometrics, and review nutrition & workout history."}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Link href="/coach/workouts">
                <Button variant="primary" size="sm" leftIcon={<Dumbbell className="w-4 h-4" />}>
                  {isRtl ? "خطة تدريب جديدة" : "New Workout Plan"}
                </Button>
              </Link>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p className="text-sm text-[#929BA8]">
                {isRtl ? "جاري تحميل قائمة المتدربين..." : "Loading assigned athletes..."}
              </p>
            </div>
          ) : trainees.length === 0 ? (
            <Card className="bg-[#171B23] border-[#343B46] text-center p-12">
              <Users className="w-12 h-12 text-[#929BA8] mx-auto opacity-40 mb-3" />
              <h3 className="text-lg font-bold text-[#E5E9EF]">
                {isRtl ? "لا يوجد رياضيون معينون حالياً" : "No Assigned Athletes Found"}
              </h3>
              <p className="text-sm text-[#929BA8] max-w-md mx-auto mt-1 mb-6">
                {isRtl
                  ? "يتم تعيين الرياضيين للمدرب تلقائياً عند إنشاء خطة تدريبية لهم. أنشئ خطتك الأولى الآن."
                  : "Athletes are linked to your coach account when you create a coaching plan for them. Create your first plan to get started."}
              </p>
              <Link href="/coach/workouts">
                <Button variant="primary" size="sm">
                  {isRtl ? "إنشاء خطة تدريبية" : "Create Coaching Plan"}
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Trainees List */}
              <div className="lg:col-span-4 space-y-3">
                <Input
                  placeholder={isRtl ? "بحث عن رياضي..." : "Search athlete by name or ID..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-4 h-4 text-[#929BA8]" />}
                />

                <div className="space-y-2 max-h-[700px] overflow-y-auto pe-1">
                  {filteredTrainees.map((t) => {
                    const isSelected = t.traineeId === selectedTraineeId;
                    return (
                      <div
                        key={t.traineeId}
                        onClick={() => setSelectedTraineeId(t.traineeId)}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all text-start ${
                          isSelected
                            ? "bg-[#222833] border-[#D6A85F] shadow-lg shadow-black/40"
                            : "bg-[#171B23] border-[#343B46] hover:border-[#D6A85F]/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#090B10] border border-[#343B46] flex items-center justify-center font-bold text-xs text-[#D6A85F]">
                              {t.traineeName.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="text-sm font-semibold text-[#E5E9EF]">{t.traineeName}</h4>
                              <p className="text-[11px] text-[#929BA8]">ID: #{t.traineeId}</p>
                            </div>
                          </div>
                          <Chevron className={`w-4 h-4 ${isSelected ? "text-[#D6A85F]" : "text-[#929BA8]"}`} />
                        </div>

                        {t.activePlanName && (
                          <div className="mt-2 pt-2 border-t border-[#343B46]/60 flex items-center justify-between text-[11px]">
                            <span className="text-[#929BA8]">{isRtl ? "الخطة النشطة:" : "Active Plan:"}</span>
                            <span className="text-[#D6A85F] font-medium truncate max-w-[140px]">{t.activePlanName}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Selected Trainee Deep-Dive */}
              <div className="lg:col-span-8 space-y-6">
                {selectedTrainee && (
                  <>
                    {/* Trainee Profile & Quick Action Card */}
                    <Card className="bg-[#171B23] border-[#343B46]">
                      <CardHeader className="p-5 border-b border-[#343B46] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3 text-start">
                          <div className="w-12 h-12 rounded-2xl bg-[#222833] border border-[#343B46] flex items-center justify-center font-black text-sm text-[#D6A85F]">
                            {selectedTrainee.traineeName.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <CardTitle className="text-lg font-bold text-[#E5E9EF]">
                                {selectedTrainee.traineeName}
                              </CardTitle>
                              <Badge variant="champagne" size="sm">
                                Athlete #{selectedTrainee.traineeId}
                              </Badge>
                            </div>
                            <CardDescription className="text-xs text-[#929BA8] mt-0.5">
                              {traineeProfile
                                ? `${traineeProfile.sexCategory || "Athlete"} • ${traineeProfile.heightCm} cm • Time Zone: ${traineeProfile.timeZoneId}`
                                : isRtl ? "جاري تحميل الملف الشخصي..." : "Profile details..."}
                            </CardDescription>
                          </div>
                        </div>

                        {/* Quick Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/coach/nutrition/assessments?traineeId=${selectedTrainee.traineeId}`}>
                            <Button variant="secondary" size="sm" leftIcon={<Scale className="w-3.5 h-3.5" />}>
                              {isRtl ? "تسجيل InBody" : "New Scan"}
                            </Button>
                          </Link>
                          <Link href={`/coach/nutrition/calculations?traineeId=${selectedTrainee.traineeId}`}>
                            <Button variant="primary" size="sm" leftIcon={<Calculator className="w-3.5 h-3.5" />}>
                              {isRtl ? "حساب سعرات" : "Calculate"}
                            </Button>
                          </Link>
                          <Link href={`/coach/nutrition/plans?traineeId=${selectedTrainee.traineeId}`}>
                            <Button variant="ghost" size="sm" leftIcon={<Apple className="w-3.5 h-3.5" />}>
                              {isRtl ? "خطة غذاء" : "Meal Plan"}
                            </Button>
                          </Link>
                        </div>
                      </CardHeader>

                      <CardContent className="p-5">
                        {loadingDetails ? (
                          <div className="flex items-center justify-center py-8">
                            <Spinner size="md" className="text-[#D6A85F]" />
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-start">
                            <div className="p-3 rounded-xl bg-[#222833]/60 border border-[#343B46]">
                              <span className="text-[11px] text-[#929BA8] block">{isRtl ? "خطط التدريب" : "Workout Plans"}</span>
                              <span className="text-lg font-bold text-[#E5E9EF]">{traineeWorkoutPlans.length}</span>
                            </div>
                            <div className="p-3 rounded-xl bg-[#222833]/60 border border-[#343B46]">
                              <span className="text-[11px] text-[#929BA8] block">{isRtl ? "فحوصات InBody" : "InBody Scans"}</span>
                              <span className="text-lg font-bold text-[#E5E9EF]">{assessments.length}</span>
                            </div>
                            <div className="p-3 rounded-xl bg-[#222833]/60 border border-[#343B46]">
                              <span className="text-[11px] text-[#929BA8] block">{isRtl ? "الحسابات الغذائية" : "Calculations"}</span>
                              <span className="text-lg font-bold text-[#E5E9EF]">{calculations.length}</span>
                            </div>
                            <div className="p-3 rounded-xl bg-[#222833]/60 border border-[#343B46]">
                              <span className="text-[11px] text-[#929BA8] block">{isRtl ? "سجلات الوجبات" : "Meal Logs"}</span>
                              <span className="text-lg font-bold text-[#E5E9EF]">{foodIntake.length}</span>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Assigned Workout Plans */}
                    <Card className="bg-[#171B23] border-[#343B46]">
                      <CardHeader className="p-4 border-b border-[#343B46] flex flex-row items-center justify-between">
                        <CardTitle className="text-sm font-bold text-[#E5E9EF] flex items-center gap-2">
                          <Dumbbell className="w-4 h-4 text-[#D6A85F]" />
                          <span>{isRtl ? "الخطط التدريبية المسندة" : "Prescribed Workout Plans"}</span>
                        </CardTitle>
                        <Link href="/coach/workouts">
                          <Button variant="ghost" size="sm" className="text-xs text-[#D6A85F]">
                            {isRtl ? "إدارة الخطط" : "Manage Plans"}
                            <Chevron className="w-3 h-3 ms-1" />
                          </Button>
                        </Link>
                      </CardHeader>
                      <CardContent className="p-4 space-y-2">
                        {traineeWorkoutPlans.length === 0 ? (
                          <p className="text-xs text-[#929BA8] py-4 text-center">
                            {isRtl ? "لا توجد خطط تدريب مسجلة لهذا الرياضي." : "No workout plans for this athlete."}
                          </p>
                        ) : (
                          traineeWorkoutPlans.map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between p-3 rounded-xl bg-[#222833]/40 border border-[#343B46] text-start"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="text-sm font-semibold text-[#E5E9EF]">{p.name}</h4>
                                  <Badge variant={p.status === 1 ? "success" : "neutral"} size="sm">
                                    {p.status === 1 ? "Active" : p.status === 0 ? "Draft" : "Cancelled"}
                                  </Badge>
                                </div>
                                <p className="text-[11px] text-[#929BA8] mt-0.5">
                                  {p.startDate} → {p.endDate} • {p.daysCount} {isRtl ? "أيام" : "Days"}
                                </p>
                              </div>
                              <Link href={`/coach/workouts/${p.id}`}>
                                <Button variant="ghost" size="sm" className="text-xs text-[#D6A85F]">
                                  {isRtl ? "عرض" : "View"}
                                </Button>
                              </Link>
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>

                    {/* Latest InBody Assessment & Nutrition Calculations */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* InBody Summary */}
                      <Card className="bg-[#171B23] border-[#343B46]">
                        <CardHeader className="p-4 border-b border-[#343B46] flex flex-row items-center justify-between">
                          <CardTitle className="text-xs font-bold text-[#E5E9EF] flex items-center gap-1.5">
                            <Scale className="w-4 h-4 text-[#D6A85F]" />
                            <span>{isRtl ? "آخر فحص InBody" : "Latest InBody Scan"}</span>
                          </CardTitle>
                          <Link href={`/coach/nutrition/assessments?traineeId=${selectedTrainee.traineeId}`}>
                            <span className="text-[11px] text-[#D6A85F] hover:underline cursor-pointer">
                              {isRtl ? "السجل الكامل" : "View All"}
                            </span>
                          </Link>
                        </CardHeader>
                        <CardContent className="p-4 text-start">
                          {assessments.length === 0 ? (
                            <p className="text-xs text-[#929BA8] py-3 text-center">
                              {isRtl ? "لم يتم تسجيل أي فحص لهذا الرياضي." : "No scans recorded yet."}
                            </p>
                          ) : (
                            <div className="space-y-2 text-xs">
                              <div className="flex justify-between">
                                <span className="text-[#929BA8]">{isRtl ? "تاريخ الفحص:" : "Date:"}</span>
                                <span className="text-[#E5E9EF] font-semibold">
                                  {new Date(assessments[0].measuredAtUtc).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#929BA8]">{isRtl ? "الوزن:" : "Weight:"}</span>
                                <span className="text-[#E5E9EF] font-semibold">{assessments[0].weightKg} kg</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#929BA8]">{isRtl ? "نسبة الدهون:" : "Body Fat %:"}</span>
                                <span className="text-[#D6A85F] font-semibold">{assessments[0].bodyFatPercentage ?? "-"}%</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#929BA8]">{isRtl ? "كتلة العضلات:" : "SMM:"}</span>
                                <span className="text-[#E5E9EF] font-semibold">{assessments[0].skeletalMuscleMassKg ?? "-"} kg</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#929BA8]">{isRtl ? "معدل الحرق (BMR):" : "BMR:"}</span>
                                <span className="text-[#E5E9EF] font-semibold">{assessments[0].deviceReportedBmrKcal ?? "-"} kcal</span>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Nutrition Targets */}
                      <Card className="bg-[#171B23] border-[#343B46]">
                        <CardHeader className="p-4 border-b border-[#343B46] flex flex-row items-center justify-between">
                          <CardTitle className="text-xs font-bold text-[#E5E9EF] flex items-center gap-1.5">
                            <Calculator className="w-4 h-4 text-[#D6A85F]" />
                            <span>{isRtl ? "الحساب الغذائي المعتمد" : "Confirmed Nutrition"}</span>
                          </CardTitle>
                          <Link href={`/coach/nutrition/calculations?traineeId=${selectedTrainee.traineeId}`}>
                            <span className="text-[11px] text-[#D6A85F] hover:underline cursor-pointer">
                              {isRtl ? "السجل الكامل" : "View All"}
                            </span>
                          </Link>
                        </CardHeader>
                        <CardContent className="p-4 text-start">
                          {calculations.length === 0 ? (
                            <p className="text-xs text-[#929BA8] py-3 text-center">
                              {isRtl ? "لا توجد حسابات غذائية مسجلة." : "No calculations calculated yet."}
                            </p>
                          ) : (
                            <div className="space-y-2 text-xs">
                              <div className="flex justify-between items-center">
                                <span className="text-[#929BA8]">{isRtl ? "الحالة:" : "Status:"}</span>
                                <Badge variant={calculations[0].isConfirmed ? "success" : "neutral"} size="sm">
                                  {calculations[0].isConfirmed ? (isRtl ? "معتمد" : "Confirmed") : (isRtl ? "مسودة" : "Draft")}
                                </Badge>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#929BA8]">{isRtl ? "السعرات المستهدفة:" : "Target Calories:"}</span>
                                <span className="text-[#D6A85F] font-bold text-sm">{calculations[0].targetCalories} kcal</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#929BA8]">{isRtl ? "البروتين:" : "Protein:"}</span>
                                <span className="text-[#E5E9EF] font-semibold">{calculations[0].proteinGrams} g</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#929BA8]">{isRtl ? "الكاربوهيدرات:" : "Carbs:"}</span>
                                <span className="text-[#E5E9EF] font-semibold">{calculations[0].carbohydrateGrams} g</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#929BA8]">{isRtl ? "الدهون:" : "Fat:"}</span>
                                <span className="text-[#E5E9EF] font-semibold">{calculations[0].fatGrams} g</span>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>

                    {/* Trainee Food Intake Journal View (Where supported) */}
                    <Card className="bg-[#171B23] border-[#343B46]">
                      <CardHeader className="p-4 border-b border-[#343B46]">
                        <CardTitle className="text-sm font-bold text-[#E5E9EF] flex items-center gap-2">
                          <UtensilsCrossed className="w-4 h-4 text-[#D6A85F]" />
                          <span>{isRtl ? "سجل وجبات الرياضي الفعلية" : "Athlete Food Intake Records"}</span>
                        </CardTitle>
                        <CardDescription className="text-xs text-[#929BA8]">
                          {isRtl
                            ? "مراجعة الوجبات والأطعمة المسجلة ذاتياً بواسطة هذا الرياضي."
                            : "Review eating occasions and foods logged by this athlete."}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="p-4 space-y-2">
                        {foodIntake.length === 0 ? (
                          <p className="text-xs text-[#929BA8] py-4 text-center">
                            {isRtl ? "لم يسجل الرياضي أي وجبات حتى الآن." : "No food intake recorded by athlete yet."}
                          </p>
                        ) : (
                          foodIntake.slice(0, 4).map((meal) => {
                            const totalCalories = meal.foods.reduce((acc, f) => acc + (f.calories || 0), 0);
                            const totalProtein = meal.foods.reduce((acc, f) => acc + (f.proteinGrams || 0), 0);
                            return (
                              <div
                                key={meal.id}
                                className="flex items-center justify-between p-3 rounded-xl bg-[#222833]/40 border border-[#343B46] text-start"
                              >
                                <div>
                                  <h4 className="text-sm font-semibold text-[#E5E9EF]">{meal.mealNameSnapshot}</h4>
                                  <p className="text-[11px] text-[#929BA8]">
                                    {new Date(meal.consumedAtUtc).toLocaleString()} • {meal.foods.length} {isRtl ? "عناصر غذائية" : "items"}
                                  </p>
                                </div>
                                <div className="text-end">
                                  <span className="text-xs font-bold text-[#D6A85F] block">{totalCalories} kcal</span>
                                  <span className="text-[10px] text-[#929BA8]">{totalProtein}g protein</span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </CardContent>
                    </Card>
                  </>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
