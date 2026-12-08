"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import {
  Apple,
  PlusCircle,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Utensils,
  Trash2,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  getCoachPlans,
  getTraineeCalculations,
  getTraineeNutritionPlans,
  createNutritionPlan,
  changeNutritionPlanStatus,
  getPlanMeals,
  createMeal,
  deleteMeal,
  addMealFood,
  deleteMealFood,
} from "@/lib/api/coach";
import { getCoachTrainees } from "@/lib/api/relationships";
import { NutritionPlan, NutritionCalculation, Meal } from "@/types/trainee";
import { AssignedTrainee, CreateNutritionPlanPayload } from "@/types/coach";

export default function CoachNutritionPlansPage() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const initialTraineeId = searchParams.get("traineeId");
  const initialCalcId = searchParams.get("calcId");

  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  const [isLoading, setIsLoading] = useState(true);
  const [, startTransition] = useTransition();

  const [trainees, setTrainees] = useState<AssignedTrainee[]>([]);
  const [selectedTraineeId, setSelectedTraineeId] = useState<number | null>(
    initialTraineeId ? parseInt(initialTraineeId, 10) : null
  );
  const [nutritionPlans, setNutritionPlans] = useState<NutritionPlan[]>([]);
  const [confirmedCalcs, setConfirmedCalcs] = useState<NutritionCalculation[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [planMeals, setPlanMeals] = useState<Meal[]>([]);
  const [loadingMeals, setLoadingMeals] = useState(false);

  // Modals
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [calcSourceId, setCalcSourceId] = useState<string>(initialCalcId || "");
  const [planStartDate, setPlanStartDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [planEndDate, setPlanEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split("T")[0];
  });
  const [targetCalories, setTargetCalories] = useState("2400");
  const [proteinGrams, setProteinGrams] = useState("160");
  const [fatGrams, setFatGrams] = useState("65");
  const [carbsGrams, setCarbsGrams] = useState("290");
  const [planError, setPlanError] = useState("");
  const [isSubmittingPlan, setIsSubmittingPlan] = useState(false);

  // Meal Modal
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [mealName, setMealName] = useState("");
  const [mealTimeLabel, setMealTimeLabel] = useState("");
  const [mealNotes, setMealNotes] = useState("");
  const [mealError, setMealError] = useState("");
  const [isSubmittingMeal, setIsSubmittingMeal] = useState(false);

  // Food Modal
  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [targetMealId, setTargetMealId] = useState<number | null>(null);
  const [foodName, setFoodName] = useState("");
  const [foodQty, setFoodQty] = useState("150");
  const [foodUnit, setFoodUnit] = useState("grams");
  const [foodCalories, setFoodCalories] = useState("250");
  const [foodProtein, setFoodProtein] = useState("30");
  const [foodCarbs, setFoodCarbs] = useState("15");
  const [foodFat, setFoodFat] = useState("4");
  const [foodError, setFoodError] = useState("");
  const [isSubmittingFood, setIsSubmittingFood] = useState(false);

  useEffect(() => {
    async function loadInitial() {
      try {
        const [loadedPlans, assignedTrainees] = await Promise.all([
          getCoachPlans().catch(() => []),
          user?.id ? getCoachTrainees(Number(user.id)).catch(() => []) : Promise.resolve([]),
        ]);
        const map = new Map<number, AssignedTrainee>();
        assignedTrainees.forEach((t) => {
          map.set(t.traineeId, {
            traineeId: t.traineeId,
            traineeName: t.traineeName || `Athlete #${t.traineeId}`,
            plansCount: 0,
            hasConfirmedNutrition: false,
          });
        });
        loadedPlans.forEach((p) => {
          const existing = map.get(p.traineeId);
          if (existing) {
            existing.plansCount += 1;
          } else {
            map.set(p.traineeId, {
              traineeId: p.traineeId,
              traineeName: p.traineeName || `Athlete #${p.traineeId}`,
              plansCount: 1,
              hasConfirmedNutrition: false,
            });
          }
        });
        const list = Array.from(map.values());
        setTrainees(list);

        if (!selectedTraineeId && list.length > 0) {
          setSelectedTraineeId(list[0].traineeId);
        }
      } catch (err) {
        console.error("Failed to load coach trainees:", err);
      } finally {
        setIsLoading(false);
      }
    }

    startTransition(() => {
      loadInitial();
    });
  }, [selectedTraineeId]);

  const loadTraineePlans = React.useCallback(async (tId: number) => {
    try {
      const [plansData, calcsData] = await Promise.allSettled([
        getTraineeNutritionPlans(tId),
        getTraineeCalculations(tId),
      ]);

      if (plansData.status === "fulfilled") {
        setNutritionPlans(plansData.value);
        if (plansData.value.length > 0) {
          setSelectedPlanId(plansData.value[0].id);
        } else {
          setSelectedPlanId(null);
          setPlanMeals([]);
        }
      }
      if (calcsData.status === "fulfilled") {
        const confirmed = calcsData.value.filter((c) => c.isConfirmed);
        setConfirmedCalcs(confirmed);
        if (confirmed.length > 0 && !calcSourceId) {
          setCalcSourceId(confirmed[0].id.toString());
          setTargetCalories(confirmed[0].targetCalories.toString());
          setProteinGrams(confirmed[0].proteinGrams.toString());
          setFatGrams(confirmed[0].fatGrams.toString());
          setCarbsGrams(confirmed[0].carbohydrateGrams.toString());
        }
      }
    } catch (err) {
      console.error("Failed to load nutrition plans:", err);
    }
  }, [calcSourceId]);

  useEffect(() => {
    if (selectedTraineeId) {
      startTransition(() => {
        loadTraineePlans(selectedTraineeId);
      });
    }
  }, [selectedTraineeId, loadTraineePlans]);

  const loadMealsForPlan = React.useCallback(async (pId: number) => {
    setLoadingMeals(true);
    try {
      const mealsData = await getPlanMeals(pId);
      setPlanMeals(mealsData);
    } catch (err) {
      console.error("Failed to load plan meals:", err);
      setPlanMeals([]);
    } finally {
      setLoadingMeals(false);
    }
  }, []);

  useEffect(() => {
    if (selectedPlanId) {
      startTransition(() => {
        loadMealsForPlan(selectedPlanId);
      });
    }
  }, [selectedPlanId, loadMealsForPlan]);

  function handleCalcSourceChange(cId: string) {
    setCalcSourceId(cId);
    const found = confirmedCalcs.find((c) => c.id.toString() === cId);
    if (found) {
      setTargetCalories(found.targetCalories.toString());
      setProteinGrams(found.proteinGrams.toString());
      setFatGrams(found.fatGrams.toString());
      setCarbsGrams(found.carbohydrateGrams.toString());
    }
  }

  async function handleCreatePlanSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTraineeId) return;

    setIsSubmittingPlan(true);
    setPlanError("");

    const isCalculationBased = Boolean(calcSourceId && calcSourceId.trim() !== "");

    // Validation for manual mode only
    if (!isCalculationBased) {
      const cal = parseFloat(targetCalories);
      const p = parseFloat(proteinGrams);
      const f = parseFloat(fatGrams);
      const c = parseFloat(carbsGrams);
      if (isNaN(cal) || cal <= 0 || isNaN(p) || p < 0 || isNaN(f) || f < 0 || isNaN(c) || c < 0) {
        setPlanError(
          isRtl
            ? "يرجى إدخال أرقام صحيحة وموجبة للسعرات والماكروز."
            : "Valid positive numbers are required for manual calorie and macro targets."
        );
        setIsSubmittingPlan(false);
        return;
      }
    }

    // CRITICAL: When calculation-based, manual target fields MUST be omitted (undefined)
    // to preserve the immutable calculation snapshot and satisfy backend validation rule:
    // "Calculation-based plans take an immutable snapshot of the calculation targets; omit manual target fields."
    const payload: CreateNutritionPlanPayload = {
      nutritionCalculationId: isCalculationBased ? parseInt(calcSourceId, 10) : undefined,
      startDate: planStartDate,
      endDate: planEndDate || undefined,
      targetCalories: isCalculationBased ? undefined : parseFloat(targetCalories),
      proteinGrams: isCalculationBased ? undefined : parseFloat(proteinGrams),
      fatGrams: isCalculationBased ? undefined : parseFloat(fatGrams),
      carbohydrateGrams: isCalculationBased ? undefined : parseFloat(carbsGrams),
    };

    try {
      await createNutritionPlan(selectedTraineeId, payload);
      setPlanModalOpen(false);
      await loadTraineePlans(selectedTraineeId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create nutrition plan";
      setPlanError(msg);
    } finally {
      setIsSubmittingPlan(false);
    }
  }

  async function handleStatusChange(pId: number, action: "activate" | "cancel") {
    try {
      await changeNutritionPlanStatus(pId, action);
      if (selectedTraineeId) await loadTraineePlans(selectedTraineeId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to change status";
      alert(msg);
    }
  }

  async function handleCreateMealSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlanId || !mealName.trim()) return;

    setIsSubmittingMeal(true);
    setMealError("");

    try {
      await createMeal(selectedPlanId, {
        name: mealName.trim(),
        timeLabel: mealTimeLabel.trim() || undefined,
        notes: mealNotes.trim() || undefined,
        sortOrder: planMeals.length + 1,
      });
      setMealModalOpen(false);
      setMealName("");
      setMealTimeLabel("");
      setMealNotes("");
      await loadMealsForPlan(selectedPlanId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create meal";
      setMealError(msg);
    } finally {
      setIsSubmittingMeal(false);
    }
  }

  async function handleDeleteMeal(mealId: number) {
    if (!selectedPlanId) return;
    if (!confirm(isRtl ? "هل أنت متأكد من حذف هذه الوجبة؟" : "Delete this meal template?")) return;
    try {
      await deleteMeal(selectedPlanId, mealId);
      await loadMealsForPlan(selectedPlanId);
    } catch (err) {
      console.error("Failed to delete meal:", err);
    }
  }

  function handleOpenAddFood(mId: number) {
    setTargetMealId(mId);
    setFoodName("");
    setFoodQty("150");
    setFoodUnit("grams");
    setFoodCalories("250");
    setFoodProtein("30");
    setFoodCarbs("15");
    setFoodFat("4");
    setFoodError("");
    setFoodModalOpen(true);
  }

  async function handleAddFoodSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!targetMealId || !foodName.trim()) return;

    setIsSubmittingFood(true);
    setFoodError("");

    try {
      await addMealFood(targetMealId, {
        foodName: foodName.trim(),
        quantity: parseFloat(foodQty),
        unit: foodUnit.trim(),
        calories: parseFloat(foodCalories),
        proteinGrams: parseFloat(foodProtein),
        carbohydrateGrams: parseFloat(foodCarbs),
        fatGrams: parseFloat(foodFat),
      });
      setFoodModalOpen(false);
      if (selectedPlanId) await loadMealsForPlan(selectedPlanId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to add food";
      setFoodError(msg);
    } finally {
      setIsSubmittingFood(false);
    }
  }

  async function handleDeleteFood(mealId: number, foodId: number) {
    if (!confirm(isRtl ? "هل أنت متأكد من حذف هذا العنصر الغذائي؟" : "Delete food item?")) return;
    try {
      await deleteMealFood(mealId, foodId);
      if (selectedPlanId) await loadMealsForPlan(selectedPlanId);
    } catch (err) {
      console.error("Failed to delete food:", err);
    }
  }

  const selectedPlan = nutritionPlans.find((p) => p.id === selectedPlanId);

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#343B46]">
            <div className="space-y-1 text-start">
              <div className="flex items-center gap-2">
                <Badge variant="champagne" size="sm">
                  {isRtl ? "الخطط الغذائية" : "Nutrition Plans"}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {isRtl ? "صلاحية المدرب الحصرية" : "Coach-Managed Meal Plans"}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
                {isRtl ? "تصميم وجدول الخطط الغذائية" : "Prescribed Nutrition Plans & Meals"}
              </h1>
              <p className="text-sm text-[#929BA8]">
                {isRtl
                  ? "إنشاء الخطط الغذائية بناء على الحسابات المعتمدة، وتصميم قوالب الوجبات اليومية، وتحديد عناصر الأطعمة وقيم الماكروز."
                  : "Link confirmed caloric targets into structured nutrition plans, define daily meal templates, and specify food portion macros."}
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setPlanModalOpen(true)}
              leftIcon={<PlusCircle className="w-4 h-4" />}
            >
              {isRtl ? "إنشاء خطة غذائية جديدة" : "New Nutrition Plan"}
            </Button>
          </div>

          {/* Trainee Selection Filter */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#929BA8] shrink-0">
              {isRtl ? "اختر الرياضي:" : "Select Athlete:"}
            </span>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
              {trainees.map((t) => (
                <button
                  key={t.traineeId}
                  onClick={() => setSelectedTraineeId(t.traineeId)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                    selectedTraineeId === t.traineeId
                      ? "bg-[#222833] text-[#D6A85F] border border-[#D6A85F]/50 shadow-sm"
                      : "bg-[#171B23] text-[#929BA8] border border-[#343B46] hover:text-[#E5E9EF]"
                  }`}
                >
                  {t.traineeName} (#{t.traineeId})
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p className="text-sm text-[#929BA8]">
                {isRtl ? "جاري تحميل الخطط الغذائية..." : "Loading nutrition plans..."}
              </p>
            </div>
          ) : nutritionPlans.length === 0 ? (
            <Card className="bg-[#171B23] border-[#343B46] text-center p-12">
              <Apple className="w-12 h-12 text-[#929BA8] mx-auto opacity-40 mb-3" />
              <h3 className="text-lg font-bold text-[#E5E9EF]">
                {isRtl ? "لا توجد خطط غذائية مسجلة لهذا الرياضي" : "No Nutrition Plans Configured"}
              </h3>
              <p className="text-sm text-[#929BA8] max-w-md mx-auto mt-1 mb-6">
                {isRtl
                  ? "أنشئ خطة غذائية للرياضي مع تحديد السعرات اليومية وقوالب الوجبات المقترحة."
                  : "Prescribe a nutrition plan linked to a confirmed calculation or manual macro targets."}
              </p>
              <Button variant="primary" size="sm" onClick={() => setPlanModalOpen(true)}>
                {isRtl ? "إنشاء أول خطة" : "Create First Nutrition Plan"}
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Plans List */}
              <div className="lg:col-span-4 space-y-3">
                <span className="text-xs font-semibold text-[#929BA8] block text-start">
                  {isRtl ? "خطط الرياضي الغذائية:" : "Prescribed Plans for Athlete:"}
                </span>

                <div className="space-y-2">
                  {nutritionPlans.map((p) => {
                    const isSelected = p.id === selectedPlanId;
                    return (
                      <div
                        key={p.id}
                        onClick={() => setSelectedPlanId(p.id)}
                        className={`p-4 rounded-xl border cursor-pointer transition-all text-start ${
                          isSelected
                            ? "bg-[#222833] border-[#D6A85F] shadow-lg shadow-black/40"
                            : "bg-[#171B23] border-[#343B46] hover:border-[#D6A85F]/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge variant={p.status === "Active" ? "success" : "neutral"} size="sm">
                              {p.status}
                            </Badge>
                            {p.isCurrentlyValid && (
                              <Badge variant="champagne" size="sm">
                                {isRtl ? "ساري" : "Valid"}
                              </Badge>
                            )}
                          </div>
                          <span className="text-sm font-bold text-[#D6A85F]">{p.targetCalories} kcal</span>
                        </div>

                        <div className="flex items-center justify-between text-xs text-[#929BA8] mt-2 pt-2 border-t border-[#343B46]/60">
                          <span>{p.startDate} → {p.endDate || (isRtl ? "مستمر" : "Ongoing")}</span>
                          <Chevron className={`w-3.5 h-3.5 ${isSelected ? "text-[#D6A85F]" : "text-[#929BA8]"}`} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Selected Plan Details & Meals */}
              <div className="lg:col-span-8 space-y-6">
                {selectedPlan && (
                  <>
                    {/* Plan Header Card */}
                    <Card className="bg-[#171B23] border-[#343B46] text-start">
                      <CardHeader className="p-5 border-b border-[#343B46] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge variant={selectedPlan.status === "Active" ? "success" : "neutral"} size="sm">
                              {selectedPlan.status}
                            </Badge>
                            <span className="text-xs text-[#929BA8]">
                              ID: #{selectedPlan.id}
                            </span>
                          </div>
                          <CardTitle className="text-xl font-bold text-[#E5E9EF] mt-2">
                            {selectedPlan.targetCalories} kcal / day
                          </CardTitle>
                          <CardDescription className="text-xs text-[#929BA8]">
                            {selectedPlan.startDate} → {selectedPlan.endDate || "Ongoing"}
                          </CardDescription>
                        </div>

                        {/* Status Controls */}
                        <div className="flex items-center gap-2">
                          {selectedPlan.status !== "Active" && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleStatusChange(selectedPlan.id, "activate")}
                              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                            >
                              {isRtl ? "تفعيل الخطة" : "Activate"}
                            </Button>
                          )}
                          {selectedPlan.status === "Active" && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleStatusChange(selectedPlan.id, "cancel")}
                              leftIcon={<XCircle className="w-3.5 h-3.5 text-red-400" />}
                            >
                              {isRtl ? "إلغاء الخطة" : "Cancel"}
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setMealModalOpen(true)}
                            leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
                          >
                            {isRtl ? "إضافة وجبة" : "Add Meal"}
                          </Button>
                        </div>
                      </CardHeader>

                      <CardContent className="p-5">
                        <div className="grid grid-cols-3 gap-3 text-center">
                          <div className="p-2.5 rounded-xl bg-[#222833]/60 border border-[#343B46]">
                            <span className="text-[10px] text-[#929BA8] block">{isRtl ? "البروتين" : "Protein"}</span>
                            <span className="text-base font-bold text-[#E5E9EF]">{selectedPlan.proteinGrams}g</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-[#222833]/60 border border-[#343B46]">
                            <span className="text-[10px] text-[#929BA8] block">{isRtl ? "الكاربوهيدرات" : "Carbs"}</span>
                            <span className="text-base font-bold text-[#E5E9EF]">{selectedPlan.carbohydrateGrams}g</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-[#222833]/60 border border-[#343B46]">
                            <span className="text-[10px] text-[#929BA8] block">{isRtl ? "الدهون" : "Fat"}</span>
                            <span className="text-base font-bold text-[#E5E9EF]">{selectedPlan.fatGrams}g</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Prescribed Daily Meals */}
                    <div className="space-y-4 text-start">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-[#E5E9EF] flex items-center gap-2">
                          <Utensils className="w-4 h-4 text-[#D6A85F]" />
                          <span>{isRtl ? "قوالب الوجبات اليومية الموصوفة" : "Prescribed Daily Meal Templates"}</span>
                        </h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setMealModalOpen(true)}
                          className="text-xs text-[#D6A85F]"
                        >
                          + {isRtl ? "وجبة جديدة" : "New Meal"}
                        </Button>
                      </div>

                      {loadingMeals ? (
                        <div className="flex items-center justify-center py-8">
                          <Spinner size="md" className="text-[#D6A85F]" />
                        </div>
                      ) : planMeals.length === 0 ? (
                        <Card className="bg-[#171B23] border-[#343B46] text-center p-8">
                          <Utensils className="w-8 h-8 text-[#929BA8] mx-auto opacity-40 mb-2" />
                          <p className="text-xs text-[#929BA8]">
                            {isRtl ? "لم يتم إضافة وجبات لهذه الخطة بعد. انقر على 'إضافة وجبة'." : "No meals added to this plan yet. Click 'Add Meal'."}
                          </p>
                        </Card>
                      ) : (
                        planMeals.map((meal) => (
                          <Card key={meal.id} className="bg-[#171B23] border-[#343B46]">
                            <CardHeader className="p-4 border-b border-[#343B46] flex flex-row items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className="w-7 h-7 rounded-lg bg-[#222833] border border-[#343B46] text-[#D6A85F] text-xs font-bold flex items-center justify-center">
                                  {meal.sortOrder}
                                </span>
                                <div>
                                  <h4 className="text-sm font-bold text-[#E5E9EF]">{meal.name}</h4>
                                  <span className="text-[11px] text-[#929BA8]">{meal.timeLabel || "Anytime"}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleOpenAddFood(meal.id)}
                                  className="text-xs"
                                >
                                  + {isRtl ? "إضافة طعام" : "Add Food"}
                                </Button>
                                <button
                                  onClick={() => handleDeleteMeal(meal.id)}
                                  className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10"
                                  title="Delete Meal"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </CardHeader>

                            <CardContent className="p-4 space-y-2">
                              {(!meal.foods || meal.foods.length === 0) ? (
                                <p className="text-xs text-[#929BA8] py-2 text-center">
                                  {isRtl ? "لا توجد أطعمة في هذه الوجبة." : "No foods prescribed in this meal yet."}
                                </p>
                              ) : (
                                meal.foods.map((food) => (
                                  <div
                                    key={food.id}
                                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#222833]/50 border border-[#343B46] text-xs"
                                  >
                                    <div>
                                      <span className="font-semibold text-[#E5E9EF] block">{food.foodName}</span>
                                      <span className="text-[10px] text-[#929BA8]">
                                        {food.quantity} {food.unit} • {food.calories} kcal (P: {food.proteinGrams}g, C: {food.carbohydrateGrams}g, F: {food.fatGrams}g)
                                      </span>
                                    </div>
                                    <button
                                      onClick={() => handleDeleteFood(meal.id, food.id)}
                                      className="p-1 text-red-400 hover:text-red-300"
                                      title="Remove Food"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))
                              )}
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Modal: New Nutrition Plan */}
          {planModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <div className="w-full max-w-lg rounded-2xl border border-[#343B46] bg-[#171B23] p-6 shadow-2xl space-y-5 text-start animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <h3 className="text-lg font-bold text-[#E5E9EF] flex items-center gap-2">
                    <Apple className="w-5 h-5 text-[#D6A85F]" />
                    <span>{isRtl ? "إنشاء خطة غذائية جديدة" : "New Prescribed Nutrition Plan"}</span>
                  </h3>
                  <button onClick={() => setPlanModalOpen(false)} className="p-1 rounded-lg text-[#929BA8] hover:text-[#E5E9EF]">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {planError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{planError}</span>
                  </div>
                )}

                <form onSubmit={handleCreatePlanSubmit} className="space-y-4">
                  {/* Confirmed Calculation Source */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#E5E9EF]">
                      {isRtl ? "مصدر الحساب المعتمد (اختياري)" : "Source Confirmed Calculation (Optional)"}
                    </label>
                    <select
                      className="w-full rounded-xl border border-[#343B46] bg-[#090B10] px-3.5 py-2.5 text-sm text-[#E5E9EF] focus:border-[#D6A85F] focus:outline-none transition-colors"
                      value={calcSourceId}
                      onChange={(e) => handleCalcSourceChange(e.target.value)}
                    >
                      <option value="">{isRtl ? "-- إدخال يدوي للسعرات والماكروز --" : "-- Manual Targets Entry --"}</option>
                      {confirmedCalcs.map((c) => (
                        <option key={c.id} value={c.id}>
                          Calc #{c.id} ({c.targetCalories} kcal - P: {c.proteinGrams}g, C: {c.carbohydrateGrams}g, F: {c.fatGrams}g)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "تاريخ البدء *" : "Start Date *"}
                      </label>
                      <Input
                        type="date"
                        value={planStartDate}
                        onChange={(e) => setPlanStartDate(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "تاريخ الانتهاء" : "End Date (Optional)"}
                      </label>
                      <Input
                        type="date"
                        value={planEndDate}
                        onChange={(e) => setPlanEndDate(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Calculation Snapshot vs Manual Targets */}
                  {calcSourceId && confirmedCalcs.find((c) => c.id.toString() === calcSourceId) ? (
                    (() => {
                      const selectedCalc = confirmedCalcs.find((c) => c.id.toString() === calcSourceId)!;
                      return (
                        <div className="p-3.5 rounded-xl bg-[#222833]/70 border border-[#D6A85F]/40 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#D6A85F]">
                              {isRtl
                                ? "لقطة أهداف الحساب المعتمد (ثابتة وغير قابلة للتعديل):"
                                : "Confirmed Calculation Targets (Immutable Snapshot):"}
                            </span>
                            <Badge variant="champagne" size="sm">
                              Calc #{selectedCalc.id}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-4 gap-2 text-center">
                            <div className="p-2 rounded-lg bg-[#090B10] border border-[#343B46]">
                              <span className="text-[10px] text-[#929BA8] block">{isRtl ? "السعرات" : "Calories"}</span>
                              <span className="text-sm font-bold text-[#E5E9EF]">{selectedCalc.targetCalories} kcal</span>
                            </div>
                            <div className="p-2 rounded-lg bg-[#090B10] border border-[#343B46]">
                              <span className="text-[10px] text-[#929BA8] block">{isRtl ? "بروتين" : "Protein"}</span>
                              <span className="text-sm font-bold text-[#E5E9EF]">{selectedCalc.proteinGrams}g</span>
                            </div>
                            <div className="p-2 rounded-lg bg-[#090B10] border border-[#343B46]">
                              <span className="text-[10px] text-[#929BA8] block">{isRtl ? "دهون" : "Fat"}</span>
                              <span className="text-sm font-bold text-[#E5E9EF]">{selectedCalc.fatGrams}g</span>
                            </div>
                            <div className="p-2 rounded-lg bg-[#090B10] border border-[#343B46]">
                              <span className="text-[10px] text-[#929BA8] block">{isRtl ? "كارب" : "Carbs"}</span>
                              <span className="text-sm font-bold text-[#E5E9EF]">{selectedCalc.carbohydrateGrams}g</span>
                            </div>
                          </div>
                          <p className="text-[11px] text-[#929BA8] italic">
                            {isRtl
                              ? "سيتم اعتماد هذه الأهداف تلقائياً كلقطة ثابتة من الحساب المعتمد، ولا يُسمح بتعديلها يدوياً."
                              : "These target values will be automatically captured from the confirmed calculation snapshot; manual overrides are omitted."}
                          </p>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "الأهداف الغذائية اليدوية (السعرات والماكروز) *" : "Manual Nutritional Targets *"}
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-[#AEB7C2]">{isRtl ? "السعرات *" : "Calories *"}</label>
                          <Input
                            type="number"
                            step="1"
                            value={targetCalories}
                            onChange={(e) => setTargetCalories(e.target.value)}
                            required
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-[#AEB7C2]">{isRtl ? "البروتين (g) *" : "Protein (g) *"}</label>
                          <Input
                            type="number"
                            step="1"
                            value={proteinGrams}
                            onChange={(e) => setProteinGrams(e.target.value)}
                            required
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-[#AEB7C2]">{isRtl ? "الدهون (g) *" : "Fat (g) *"}</label>
                          <Input
                            type="number"
                            step="1"
                            value={fatGrams}
                            onChange={(e) => setFatGrams(e.target.value)}
                            required
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-[#AEB7C2]">{isRtl ? "الكارب (g) *" : "Carbs (g) *"}</label>
                          <Input
                            type="number"
                            step="1"
                            value={carbsGrams}
                            onChange={(e) => setCarbsGrams(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setPlanModalOpen(false)} disabled={isSubmittingPlan}>
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={isSubmittingPlan} isLoading={isSubmittingPlan}>
                      {isRtl ? "إنشاء الخطة" : "Create Plan"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Add Meal */}
          {mealModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-[#343B46] bg-[#171B23] p-6 shadow-2xl space-y-4 text-start animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <h3 className="text-base font-bold text-[#E5E9EF]">
                    {isRtl ? "إضافة قالب وجبة يومية" : "Add Daily Meal Template"}
                  </h3>
                  <button onClick={() => setMealModalOpen(false)} className="p-1 rounded-lg text-[#929BA8] hover:text-[#E5E9EF]">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {mealError && (
                  <p className="text-xs text-red-400">{mealError}</p>
                )}

                <form onSubmit={handleCreateMealSubmit} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs text-[#E5E9EF]">{isRtl ? "اسم الوجبة *" : "Meal Name *"}</label>
                    <Input
                      placeholder={isRtl ? "مثال: إفطار البروتين العالي" : "e.g. High-Protein Breakfast"}
                      value={mealName}
                      onChange={(e) => setMealName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-[#E5E9EF]">{isRtl ? "التوقيت المقترح" : "Suggested Timing"}</label>
                    <Input
                      placeholder={isRtl ? "مثال: 08:00 AM أو بعد التمرين" : "e.g. 08:00 AM or Post-Workout"}
                      value={mealTimeLabel}
                      onChange={(e) => setMealTimeLabel(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-[#E5E9EF]">{isRtl ? "ملاحظات وتوجيهات" : "Notes"}</label>
                    <textarea
                      rows={2}
                      className="w-full rounded-xl border border-[#343B46] bg-[#090B10] px-3 py-2 text-xs text-[#E5E9EF] focus:border-[#D6A85F] focus:outline-none"
                      placeholder={isRtl ? "توجيهات التحضير..." : "Cooking instructions..."}
                      value={mealNotes}
                      onChange={(e) => setMealNotes(e.target.value)}
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-[#343B46]">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setMealModalOpen(false)}>
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={isSubmittingMeal}>
                      {isRtl ? "حفظ الوجبة" : "Save Meal"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal: Add Food to Meal */}
          {foodModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-[#343B46] bg-[#171B23] p-6 shadow-2xl space-y-4 text-start animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <h3 className="text-base font-bold text-[#E5E9EF]">
                    {isRtl ? "إضافة عنصر غذائي للوجبة" : "Add Food Item to Meal"}
                  </h3>
                  <button onClick={() => setFoodModalOpen(false)} className="p-1 rounded-lg text-[#929BA8] hover:text-[#E5E9EF]">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {foodError && (
                  <p className="text-xs text-red-400">{foodError}</p>
                )}

                <form onSubmit={handleAddFoodSubmit} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs text-[#E5E9EF]">{isRtl ? "اسم الطعام *" : "Food Name *"}</label>
                    <Input
                      placeholder={isRtl ? "مثال: صدر دجاج مشوي" : "e.g. Grilled Chicken Breast"}
                      value={foodName}
                      onChange={(e) => setFoodName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs text-[#E5E9EF]">{isRtl ? "الكمية *" : "Quantity *"}</label>
                      <Input
                        type="number"
                        step="0.1"
                        value={foodQty}
                        onChange={(e) => setFoodQty(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-[#E5E9EF]">{isRtl ? "الوحدة *" : "Unit *"}</label>
                      <Input
                        placeholder="grams, ml, pieces"
                        value={foodUnit}
                        onChange={(e) => setFoodUnit(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#929BA8]">Calories</label>
                      <Input
                        type="number"
                        step="1"
                        value={foodCalories}
                        onChange={(e) => setFoodCalories(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#929BA8]">Protein (g)</label>
                      <Input
                        type="number"
                        step="0.1"
                        value={foodProtein}
                        onChange={(e) => setFoodProtein(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#929BA8]">Carbs (g)</label>
                      <Input
                        type="number"
                        step="0.1"
                        value={foodCarbs}
                        onChange={(e) => setFoodCarbs(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#929BA8]">Fat (g)</label>
                      <Input
                        type="number"
                        step="0.1"
                        value={foodFat}
                        onChange={(e) => setFoodFat(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-[#343B46]">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setFoodModalOpen(false)}>
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={isSubmittingFood}>
                      {isRtl ? "إضافة الطعام" : "Add Food"}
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
