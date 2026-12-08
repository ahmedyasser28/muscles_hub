"use client";

import React, { useState, useEffect } from "react";
import { Utensils, Calendar, Apple, AlertCircle, Clock } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { getNutritionPlans, getPlanMeals } from "@/lib/api/trainee";
import { NutritionPlan, Meal } from "@/types/trainee";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";

export default function NutritionPlansPage() {
  const { direction } = useLanguage();
  const { user } = useAuth();

  const [plans, setPlans] = useState<NutritionPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMeals, setIsLoadingMeals] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) return;

    (async () => {
      try {
        const data = await getNutritionPlans(user.id);
        if (!active) return;
        setPlans(data || []);
        if (data && data.length > 0) {
          const valid = data.find((p) => p.isCurrentlyValid) || data[0];
          setSelectedPlanId(valid.id);
        }
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load nutrition plans";
        setErrorMessage(msg);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [user]);

  // Load meals when selectedPlanId changes
  useEffect(() => {
    let active = true;
    if (!selectedPlanId) return;

    (async () => {
      setIsLoadingMeals(true);
      try {
        const data = await getPlanMeals(selectedPlanId);
        if (!active) return;
        setMeals(data || []);
      } catch {
        if (!active) return;
        setMeals([]);
      } finally {
        if (active) setIsLoadingMeals(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [selectedPlanId]);

  const activePlan = plans.find((p) => p.id === selectedPlanId);

  return (
    <div className="space-y-6 text-start max-w-5xl">
      <div>
        <h1 className="text-2xl font-black text-[#E5E9EF] tracking-tight flex items-center gap-2">
          <Utensils className="w-6 h-6 text-[#D6A85F]" />
          <span>{direction === "rtl" ? "الخطط الغذائية المعتمدة" : "Prescribed Nutrition Plans"}</span>
        </h1>
        <p className="text-xs text-[#929BA8] mt-1">
          {direction === "rtl"
            ? "الخطط الغذائية الرسمية المعتمدة لحساب سعراتك اليومية وجداول وجباتك المقررة."
            : "Prescribed dietary targets, macronutrient snapshots, and structured meal guidelines."}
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
            {direction === "rtl" ? "جاري تحميل الخطط الغذائية..." : "Loading nutrition plans..."}
          </p>
        </div>
      ) : plans.length === 0 ? (
        <Card className="border-[#343B46] bg-[#171B23] p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] mx-auto">
            <Utensils className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#E5E9EF]">
              {direction === "rtl" ? "لا توجد خطط غذائية مسندة حتى الآن" : "No Nutrition Plans Assigned"}
            </h3>
            <p className="text-xs text-[#929BA8] max-w-md mx-auto leading-relaxed">
              {direction === "rtl"
                ? "سيقوم مدربك بإنشاء وإسناد خطتك الغذائية المقررة وجداول الوجبات اليومية لحسابك بعد تقييم فحوصاتك وحساباتك المعتمدة."
                : "Your coach will create and assign your structured meal and macronutrient plan based on your InBody diagnostics and confirmed calculations."}
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Plan Selector Buttons if multiple plans exist */}
          {plans.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {plans.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPlanId(p.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                    selectedPlanId === p.id
                      ? "bg-[#222833] text-[#D6A85F] border-[#D6A85F]/50 shadow-sm"
                      : "bg-[#171B23] text-[#929BA8] border-[#343B46] hover:text-[#E5E9EF]"
                  }`}
                >
                  Plan #{p.id} — {p.startDate} {p.isCurrentlyValid ? "• Active" : ""}
                </button>
              ))}
            </div>
          )}

          {activePlan && (
            <div className="space-y-6">
              {/* Daily Targets Snapshot Card */}
              <Card className="border-[#343B46] bg-[#171B23] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#343B46]/70 pb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={activePlan.isCurrentlyValid ? "champagne" : "neutral"} size="sm" dot>
                        {activePlan.isCurrentlyValid ? "Currently Active" : activePlan.status}
                      </Badge>
                      <span className="text-xs text-[#929BA8] font-mono">Plan #{activePlan.id}</span>
                    </div>
                    <div className="text-xs text-[#AEB7C2] flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#D6A85F]" />
                      <span>
                        {activePlan.startDate} {activePlan.endDate ? `to ${activePlan.endDate}` : "(Ongoing)"}
                      </span>
                    </div>
                  </div>

                  <div className="text-end">
                    <span className="text-[10px] text-[#929BA8] uppercase block">Daily Calorie Target</span>
                    <strong className="text-2xl font-black text-[#E5E9EF]">{activePlan.targetCalories} kcal</strong>
                  </div>
                </div>

                {/* Macro Target Pillars */}
                <div className="grid grid-cols-3 gap-3 text-center text-xs">
                  <div className="p-3 rounded-xl bg-[#090B10] border border-emerald-500/20 space-y-0.5">
                    <span className="text-[10px] text-emerald-400 font-bold uppercase block">Protein</span>
                    <strong className="text-lg font-black text-[#E5E9EF]">{activePlan.proteinGrams} g</strong>
                    <span className="text-[10px] text-[#929BA8] block">~{(activePlan.proteinGrams * 4).toFixed(0)} kcal</span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#090B10] border border-amber-500/20 space-y-0.5">
                    <span className="text-[10px] text-amber-400 font-bold uppercase block">Fat</span>
                    <strong className="text-lg font-black text-[#E5E9EF]">{activePlan.fatGrams} g</strong>
                    <span className="text-[10px] text-[#929BA8] block">~{(activePlan.fatGrams * 9).toFixed(0)} kcal</span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#090B10] border border-sky-500/20 space-y-0.5">
                    <span className="text-[10px] text-sky-400 font-bold uppercase block">Carbohydrates</span>
                    <strong className="text-lg font-black text-[#E5E9EF]">{activePlan.carbohydrateGrams} g</strong>
                    <span className="text-[10px] text-[#929BA8] block">~{(activePlan.carbohydrateGrams * 4).toFixed(0)} kcal</span>
                  </div>
                </div>
              </Card>

              {/* Prescribed Meals & Foods */}
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#E5E9EF] flex items-center gap-2">
                  <Apple className="w-5 h-5 text-[#D6A85F]" />
                  <span>{direction === "rtl" ? "الوجبات المقررة في الخطة" : "Prescribed Daily Meals"}</span>
                </h2>

                {isLoadingMeals ? (
                  <div className="p-8 text-center">
                    <Spinner size="md" className="text-[#D6A85F]" />
                  </div>
                ) : meals.length === 0 ? (
                  <Card className="border-[#343B46] bg-[#171B23] p-6 text-center text-xs text-[#929BA8]">
                    {direction === "rtl"
                      ? "لم يتم إضافة وجبات مفصلة بعد لهذه الخطة الغذائية."
                      : "No structured meals have been added to this nutrition plan yet."}
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {meals.map((meal) => (
                      <Card key={meal.id} className="border-[#343B46] bg-[#171B23] p-4 space-y-3">
                        <div className="flex items-center justify-between border-b border-[#343B46]/60 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-[#222833] text-[10px] font-bold text-[#D6A85F] flex items-center justify-center">
                              M{meal.sortOrder || 1}
                            </span>
                            <div>
                              <h3 className="text-sm font-bold text-[#E5E9EF]">{meal.name}</h3>
                              {meal.timeLabel && (
                                <span className="text-[10px] text-[#929BA8] flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-[#D6A85F]" />
                                  {meal.timeLabel}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="text-xs text-[#AEB7C2]">
                            {meal.foods?.length || 0} Foods
                          </span>
                        </div>

                        {meal.notes && (
                          <p className="text-xs text-[#929BA8] italic">{meal.notes}</p>
                        )}

                        {meal.foods && meal.foods.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            {meal.foods.map((food) => (
                              <div
                                key={food.id}
                                className="p-2.5 rounded-lg bg-[#090B10] border border-[#343B46] flex items-center justify-between text-xs"
                              >
                                <div>
                                  <span className="font-semibold text-[#E5E9EF] block">{food.foodName}</span>
                                  <span className="text-[10px] text-[#929BA8]">
                                    {food.quantity} {food.unit}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 text-end">
                                  <span className="text-xs font-bold text-[#D6A85F]">{food.calories} kcal</span>
                                  <span className="text-[10px] text-[#AEB7C2] hidden sm:inline">
                                    P: {food.proteinGrams}g | C: {food.carbohydrateGrams}g | F: {food.fatGrams}g
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
