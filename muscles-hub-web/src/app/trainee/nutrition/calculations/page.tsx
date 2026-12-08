"use client";

import React, { useState, useEffect } from "react";
import {
  Calculator,
  CheckCircle2,
  AlertCircle,
  Target,
  Flame,
  Zap,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { getNutritionCalculations } from "@/lib/api/trainee";
import { NutritionCalculation } from "@/types/trainee";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";

export default function NutritionCalculationsPage() {
  const { direction } = useLanguage();
  const { user } = useAuth();

  const [calculations, setCalculations] = useState<NutritionCalculation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) return;

    (async () => {
      try {
        const calcData = await getNutritionCalculations(user.id);
        if (!active) return;
        setCalculations(calcData || []);
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load nutrition calculations";
        setFeedback({ type: "error", text: msg });
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="space-y-6 text-start max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#343B46]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="champagne" size="sm">
              {direction === "rtl" ? "الحسابات المعتمدة" : "Prescribed Calculations"}
            </Badge>
          </div>
          <h1 className="text-2xl font-black text-[#E5E9EF] tracking-tight flex items-center gap-2">
            <Calculator className="w-6 h-6 text-[#D6A85F]" />
            <span>{direction === "rtl" ? "حسابات التغذية والماكروز" : "Authoritative Nutrition Calculations"}</span>
          </h1>
          <p className="text-xs text-[#929BA8] mt-1">
            {direction === "rtl"
              ? "معدلات الطاقة المصروفة BMR، واحتياج السعرات TDEE، وتوزيع الماكروز المعتمدة رسمياً من مدربك."
              : "Diagnostic energy expenditure, TDEE, target calories, and macro distributions prescribed by your coach."}
          </p>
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

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <Spinner size="lg" />
          <p className="text-xs text-[#929BA8]">
            {direction === "rtl" ? "جاري تحميل الحسابات الغذائية..." : "Loading calculations..."}
          </p>
        </div>
      ) : calculations.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-[#343B46] bg-[#171B23]/40 text-center space-y-3">
          <Calculator className="w-12 h-12 text-[#929BA8] mx-auto opacity-40" />
          <div>
            <h3 className="text-base font-bold text-[#E5E9EF]">
              {direction === "rtl" ? "لا توجد حسابات تغذية مسجلة حتى الآن" : "No nutrition calculations yet"}
            </h3>
            <p className="text-xs text-[#929BA8] mt-1 max-w-md mx-auto leading-relaxed">
              {direction === "rtl"
                ? "سيقوم مدربك بتقييم فحوصات InBody الخاصة بك وحساب احتياجك المعتمد من السعرات والماكروز اليومية وتعيينها لحسابك."
                : "Your coach will evaluate your InBody diagnostic scans and compute your authoritative caloric targets and macronutrient distributions."}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {calculations.map((calc) => {
            return (
              <div
                key={calc.id}
                className="p-5 rounded-2xl border border-[#343B46] bg-[#171B23] space-y-4 hover:border-[#D6A85F]/30 transition-colors"
              >
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#343B46] pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-[#222833] text-[#D6A85F]">
                      <Target className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#E5E9EF]">
                          {direction === "rtl" ? "حساب رقم #" : "Calculation #"}
                          {calc.id}
                        </span>
                        <Badge variant={calc.isConfirmed ? "success" : "neutral"} size="sm">
                          {calc.isConfirmed
                            ? direction === "rtl"
                              ? "معتمد من المدرب"
                              : "Confirmed by Coach"
                            : direction === "rtl"
                            ? "بانتظار الاعتماد"
                            : "Pending Confirmation"}
                        </Badge>
                        {calc.staleAssessmentOverride && (
                          <Badge variant="warning" size="sm">
                            {direction === "rtl" ? "استثناء فحص قديم (المدرب)" : "Stale Scan Override (Coach)"}
                          </Badge>
                        )}
                      </div>
                      <span className="text-[11px] text-[#929BA8]">
                        {new Date(calc.calculatedAtUtc).toLocaleDateString(
                          direction === "rtl" ? "ar-EG" : "en-US",
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="text-end">
                    <span className="text-[11px] text-[#929BA8] block">
                      {direction === "rtl" ? "الهدف اليومي المستهدف" : "Target Daily Intake"}
                    </span>
                    <span className="text-xl font-black text-[#D6A85F]">
                      {calc.targetCalories.toLocaleString()} <span className="text-xs font-normal text-[#929BA8]">kcal</span>
                    </span>
                  </div>
                </div>

                {/* Energy Expenditure Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-[#090B10] border border-[#343B46]">
                    <div className="flex items-center gap-1.5 text-[10px] text-[#929BA8] font-bold uppercase">
                      <Flame className="w-3.5 h-3.5 text-[#D6A85F]" />
                      <span>{direction === "rtl" ? "الأيض BMR" : "BMR"}</span>
                    </div>
                    <span className="text-sm font-bold text-[#E5E9EF] mt-1 block">
                      {(calc.deviceReportedBmrKcal || 0).toLocaleString()} kcal
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#090B10] border border-[#343B46]">
                    <div className="flex items-center gap-1.5 text-[10px] text-[#929BA8] font-bold uppercase">
                      <Zap className="w-3.5 h-3.5 text-[#D6A85F]" />
                      <span>{direction === "rtl" ? "الاستهلاك TDEE" : "TDEE"}</span>
                    </div>
                    <span className="text-sm font-bold text-[#E5E9EF] mt-1 block">
                      {calc.tdeeKcal.toLocaleString()} kcal
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#090B10] border border-[#343B46]">
                    <span className="text-[10px] text-[#929BA8] block font-bold uppercase">
                      {direction === "rtl" ? "معامل النشاط" : "Activity Factor"}
                    </span>
                    <span className="text-sm font-bold text-[#E5E9EF] mt-1 block">
                      {calc.activityFactor}x
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#090B10] border border-[#343B46]">
                    <span className="text-[10px] text-[#929BA8] block font-bold uppercase">
                      {direction === "rtl" ? "تعديل الهدف" : "Goal Adjustment"}
                    </span>
                    <span className="text-sm font-bold text-[#E5E9EF] mt-1 block">
                      {calc.goalAdjustmentPercent > 0 ? `+${calc.goalAdjustmentPercent}%` : `${calc.goalAdjustmentPercent}%`}
                    </span>
                  </div>
                </div>

                {/* Macronutrient Distribution */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#E5E9EF] block">
                    {direction === "rtl" ? "توزيع الماكروز اليومي" : "Prescribed Daily Macronutrient Distribution"}
                  </span>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 rounded-xl bg-[#222833]/50 border border-[#343B46]">
                      <div className="text-[10px] text-[#929BA8] font-bold uppercase">
                        {direction === "rtl" ? "بروتين" : "Protein"}
                      </div>
                      <div className="text-base font-black text-[#E5E9EF] mt-0.5">
                        {calc.proteinGrams}g
                      </div>
                      <div className="text-[10px] text-[#D6A85F] mt-0.5">
                        {Math.round((calc.proteinGrams * 4 / calc.targetCalories) * 100)}%
                        <span className="text-[#929BA8] ms-1">({calc.proteinFactorGPerKg} g/kg)</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#222833]/50 border border-[#343B46]">
                      <div className="text-[10px] text-[#929BA8] font-bold uppercase">
                        {direction === "rtl" ? "كربوهيدرات" : "Carbohydrates"}
                      </div>
                      <div className="text-base font-black text-[#E5E9EF] mt-0.5">
                        {calc.carbohydrateGrams}g
                      </div>
                      <div className="text-[10px] text-[#D6A85F] mt-0.5">
                        {Math.round((calc.carbohydrateGrams * 4 / calc.targetCalories) * 100)}%
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#222833]/50 border border-[#343B46]">
                      <div className="text-[10px] text-[#929BA8] font-bold uppercase">
                        {direction === "rtl" ? "دهون صحية" : "Dietary Fats"}
                      </div>
                      <div className="text-base font-black text-[#E5E9EF] mt-0.5">
                        {calc.fatGrams}g
                      </div>
                      <div className="text-[10px] text-[#D6A85F] mt-0.5">
                        {Math.round((calc.fatGrams * 9 / calc.targetCalories) * 100)}%
                        <span className="text-[#929BA8] ms-1">({calc.fatFactorGPerKg} g/kg)</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 text-[10px] text-[#929BA8] flex items-center justify-between border-t border-[#343B46]/40">
                  <span>Based on InBody Assessment #{calc.inBodyAssessmentId}</span>
                  <span>Equation: Katch-McArdle / Standard Fitness Formula</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
