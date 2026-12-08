"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Calculator,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  ShieldAlert,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  getCoachPlans,
  getTraineeAssessments,
  getTraineeCalculations,
  calculateNutrition,
  confirmCalculation,
} from "@/lib/api/coach";
import { NutritionCalculation, InBodyAssessment } from "@/types/trainee";
import { AssignedTrainee, CalculateNutritionPayload } from "@/types/coach";

export default function CoachCalculationsPage() {
  const searchParams = useSearchParams();
  const initialTraineeId = searchParams.get("traineeId");
  const initialScanId = searchParams.get("scanId");

  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  const [isLoading, setIsLoading] = useState(true);
  const [, startTransition] = useTransition();
  const [nowTime] = useState(() => Date.now());

  const [trainees, setTrainees] = useState<AssignedTrainee[]>([]);
  const [selectedTraineeId, setSelectedTraineeId] = useState<number | null>(
    initialTraineeId ? parseInt(initialTraineeId, 10) : null
  );
  const [calculations, setCalculations] = useState<NutritionCalculation[]>([]);
  const [availableScans, setAvailableScans] = useState<InBodyAssessment[]>([]);
  const [loadingCalcs, setLoadingCalcs] = useState(false);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedScanId, setSelectedScanId] = useState<string>(initialScanId || "");
  const [activityFactor, setActivityFactor] = useState("1.5");
  const [goalAdjustment, setGoalAdjustment] = useState("-10");
  const [proteinFactor, setProteinFactor] = useState("2.2");
  const [fatFactor, setFatFactor] = useState("0.8");
  const [proceedWithStale, setProceedWithStale] = useState(false);
  const [calcError, setCalcError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);

  useEffect(() => {
    async function loadInitial() {
      try {
        const loadedPlans = await getCoachPlans();
        const map = new Map<number, AssignedTrainee>();
        loadedPlans.forEach((p) => {
          if (!map.has(p.traineeId)) {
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

  const loadTraineeData = React.useCallback(async (tId: number) => {
    setLoadingCalcs(true);
    try {
      const [calcsData, scansData] = await Promise.allSettled([
        getTraineeCalculations(tId),
        getTraineeAssessments(tId),
      ]);

      if (calcsData.status === "fulfilled") setCalculations(calcsData.value);
      if (scansData.status === "fulfilled") {
        setAvailableScans(scansData.value);
        if (scansData.value.length > 0 && !selectedScanId) {
          setSelectedScanId(scansData.value[0].id.toString());
        }
      }
    } catch (err) {
      console.error("Failed to load calculations:", err);
    } finally {
      setLoadingCalcs(false);
    }
  }, [selectedScanId]);

  useEffect(() => {
    if (selectedTraineeId) {
      startTransition(() => {
        loadTraineeData(selectedTraineeId);
      });
    }
  }, [selectedTraineeId, loadTraineeData]);

  function isScanStale(measuredAt?: string): boolean {
    if (!measuredAt) return false;
    const scanDate = new Date(measuredAt).getTime();
    const daysOld = (nowTime - scanDate) / (1000 * 3600 * 24);
    return daysOld > 60;
  }

  const selectedScanObj = availableScans.find((s) => s.id.toString() === selectedScanId);
  const scanIsStale = selectedScanObj ? isScanStale(selectedScanObj.measuredAtUtc) : false;

  function handleOpenCreate() {
    setCalcError("");
    setModalOpen(true);
  }

  async function handleCalculateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTraineeId) return;
    const scanId = parseInt(selectedScanId, 10);
    if (isNaN(scanId) || scanId <= 0) {
      setCalcError(isRtl ? "يرجى اختيار فحص InBody." : "Please select an InBody scan.");
      return;
    }

    if (scanIsStale && !proceedWithStale) {
      setCalcError(
        isRtl
          ? "هذا الفحص قديم (أكثر من 60 يوماً). يجب تفعيل خيار تفويض التجاوز للمتابعة."
          : "Selected assessment is older than 60 days. You must check the authorized override to proceed."
      );
      return;
    }

    setIsSubmitting(true);
    setCalcError("");

    const payload: CalculateNutritionPayload = {
      inBodyAssessmentId: scanId,
      activityFactor: parseFloat(activityFactor),
      goalAdjustmentPercent: parseFloat(goalAdjustment),
      proteinFactorGPerKg: parseFloat(proteinFactor),
      fatFactorGPerKg: parseFloat(fatFactor),
      proceedWithStaleAssessment: scanIsStale ? proceedWithStale : false,
    };

    try {
      await calculateNutrition(selectedTraineeId, payload);
      setModalOpen(false);
      await loadTraineeData(selectedTraineeId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to calculate nutrition";
      setCalcError(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirm(calculationId: number) {
    setConfirmingId(calculationId);
    try {
      await confirmCalculation(calculationId);
      if (selectedTraineeId) {
        await loadTraineeData(selectedTraineeId);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to confirm calculation";
      alert(msg);
    } finally {
      setConfirmingId(null);
    }
  }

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
                  {isRtl ? "محرك التغذية" : "Nutrition Calculations"}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {isRtl ? "صلاحية المدرب الحصرية" : "Coach Confirmation Authority"}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
                {isRtl ? "احتساب واعتماد السعرات والماكروز" : "Authoritative Caloric Equations"}
              </h1>
              <p className="text-sm text-[#929BA8]">
                {isRtl
                  ? "احتساب الطاقة المستهدفة بناء على BMR و TDEE، وتطبيق أهداف التضخيم/التنشيف، وتجاوز الفحوصات القديمة بتفويض معتمد، وتثبيت الحسابات لربطها بالخطط."
                  : "Calculate TDEE from InBody BMR, adjust for surplus/deficit, override stale scans with authorized consent, and confirm targets for plan generation."}
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenCreate}
              leftIcon={<PlusCircle className="w-4 h-4" />}
            >
              {isRtl ? "احتساب جديد للرياضي" : "New Calculation"}
            </Button>
          </div>

          {/* Trainee Filter */}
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

          {isLoading || loadingCalcs ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p className="text-sm text-[#929BA8]">
                {isRtl ? "جاري تحميل الحسابات الغذائية..." : "Loading nutrition equations..."}
              </p>
            </div>
          ) : calculations.length === 0 ? (
            <Card className="bg-[#171B23] border-[#343B46] text-center p-12">
              <Calculator className="w-12 h-12 text-[#929BA8] mx-auto opacity-40 mb-3" />
              <h3 className="text-lg font-bold text-[#E5E9EF]">
                {isRtl ? "لا توجد حسابات غذائية مسجلة لهذا الرياضي" : "No Calculations Found"}
              </h3>
              <p className="text-sm text-[#929BA8] max-w-md mx-auto mt-1 mb-6">
                {isRtl
                  ? "استخدم فحص InBody لاحتساب السعرات المستهدفة والماكروز وفق أهداف الرياضي."
                  : "Derive daily target calories, protein, carbs, and fat distribution from an InBody assessment."}
              </p>
              <Button variant="primary" size="sm" onClick={handleOpenCreate}>
                {isRtl ? "احتساب الآن" : "Calculate Now"}
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {calculations.map((calc) => (
                <Card
                  key={calc.id}
                  className="bg-[#171B23] border-[#343B46] hover:border-[#D6A85F]/50 transition-all flex flex-col justify-between text-start"
                >
                  <CardHeader className="p-5 pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant={calc.isConfirmed ? "success" : "neutral"} size="sm">
                            {calc.isConfirmed
                              ? (isRtl ? "معتمد (مقفل)" : "Confirmed (Locked)")
                              : (isRtl ? "مسودة" : "Draft (Unconfirmed)")}
                          </Badge>
                          {calc.staleAssessmentOverride && (
                            <Badge variant="danger" size="sm">
                              {isRtl ? "تجاوز فحص قديم" : "Stale Override"}
                            </Badge>
                          )}
                        </div>
                        <span className="text-[11px] text-[#929BA8] block mt-1">
                          {new Date(calc.calculatedAtUtc).toLocaleDateString()} • v{calc.methodVersion}
                        </span>
                      </div>

                      <div className="text-end">
                        <span className="text-xl font-extrabold text-[#D6A85F] block">
                          {calc.targetCalories}
                        </span>
                        <span className="text-[10px] text-[#929BA8] uppercase tracking-wider">kcal / day</span>
                      </div>
                    </div>

                    {/* Macronutrient Distribution */}
                    <div className="grid grid-cols-3 gap-2 pt-4 mt-2 border-t border-[#343B46]/60 text-center">
                      <div className="p-2 rounded-lg bg-[#222833]/60 border border-[#343B46]">
                        <span className="text-[10px] text-[#929BA8] block">{isRtl ? "بروتين" : "Protein"}</span>
                        <span className="text-sm font-bold text-[#E5E9EF]">{calc.proteinGrams}g</span>
                      </div>
                      <div className="p-2 rounded-lg bg-[#222833]/60 border border-[#343B46]">
                        <span className="text-[10px] text-[#929BA8] block">{isRtl ? "كارب" : "Carbs"}</span>
                        <span className="text-sm font-bold text-[#E5E9EF]">{calc.carbohydrateGrams}g</span>
                      </div>
                      <div className="p-2 rounded-lg bg-[#222833]/60 border border-[#343B46]">
                        <span className="text-[10px] text-[#929BA8] block">{isRtl ? "دهون" : "Fat"}</span>
                        <span className="text-sm font-bold text-[#E5E9EF]">{calc.fatGrams}g</span>
                      </div>
                    </div>

                    {/* Calculation Multipliers */}
                    <div className="pt-3 mt-3 border-t border-[#343B46]/40 space-y-1 text-xs text-[#929BA8]">
                      <div className="flex justify-between">
                        <span>BMR Device:</span>
                        <span className="text-[#E5E9EF]">{calc.deviceReportedBmrKcal} kcal</span>
                      </div>
                      <div className="flex justify-between">
                        <span>TDEE:</span>
                        <span className="text-[#E5E9EF]">{calc.tdeeKcal} kcal</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{isRtl ? "تعديل الهدف:" : "Goal Adjustment:"}</span>
                        <span className="text-[#D6A85F] font-semibold">{calc.goalAdjustmentPercent}%</span>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-5 pt-3 border-t border-[#343B46]/60 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#929BA8]">Calc ID: #{calc.id}</span>

                    {!calc.isConfirmed ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleConfirm(calc.id)}
                        disabled={confirmingId === calc.id}
                        isLoading={confirmingId === calc.id}
                        leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        {isRtl ? "اعتماد الحساب (تأكيد)" : "Confirm Target"}
                      </Button>
                    ) : (
                      <Link href={`/coach/nutrition/plans?traineeId=${calc.traineeId}&calcId=${calc.id}`}>
                        <Button variant="ghost" size="sm" className="text-xs text-[#D6A85F]">
                          {isRtl ? "إنشاء خطة وجبات" : "Build Plan"}
                          <Chevron className="w-3.5 h-3.5 ms-1" />
                        </Button>
                      </Link>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Modal: New Calculation */}
          {modalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <div className="w-full max-w-lg rounded-2xl border border-[#343B46] bg-[#171B23] p-6 shadow-2xl space-y-5 text-start animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <h3 className="text-lg font-bold text-[#E5E9EF] flex items-center gap-2">
                    <Calculator className="w-5 h-5 text-[#D6A85F]" />
                    <span>{isRtl ? "احتساب سعرات وماكروز جديدة" : "New Caloric & Macro Calculation"}</span>
                  </h3>
                  <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-[#929BA8] hover:text-[#E5E9EF]">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {calcError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{calcError}</span>
                  </div>
                )}

                <form onSubmit={handleCalculateSubmit} className="space-y-4">
                  {/* Assessment Selector */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#E5E9EF]">
                      {isRtl ? "فحص InBody المعتمد *" : "Source InBody Assessment *"}
                    </label>
                    {availableScans.length === 0 ? (
                      <p className="text-xs text-red-400">
                        {isRtl
                          ? "لا توجد فحوصات InBody لهذا الرياضي. يجب تسجيل فحص أولاً."
                          : "No InBody scans available for this athlete. Record a scan first."}
                      </p>
                    ) : (
                      <select
                        className="w-full rounded-xl border border-[#343B46] bg-[#090B10] px-3.5 py-2.5 text-sm text-[#E5E9EF] focus:border-[#D6A85F] focus:outline-none transition-colors"
                        value={selectedScanId}
                        onChange={(e) => setSelectedScanId(e.target.value)}
                        required
                      >
                        {availableScans.map((s) => {
                          const stale = isScanStale(s.measuredAtUtc);
                          return (
                            <option key={s.id} value={s.id}>
                              #{s.id} - {new Date(s.measuredAtUtc).toLocaleDateString()} ({s.weightKg} kg, BMR: {s.deviceReportedBmrKcal} kcal) {stale ? "[STALE >60d]" : "[FRESH]"}
                            </option>
                          );
                        })}
                      </select>
                    )}
                  </div>

                  {/* Stale Warning & Override Checkbox */}
                  {scanIsStale && (
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>{isRtl ? "تنبيه: الفحص المحدد قديم (> 60 يوماً)" : "Warning: Selected scan is older than 60 days"}</span>
                      </div>
                      <p className="text-[11px] text-amber-200/80 leading-relaxed">
                        {isRtl
                          ? "قواعد النظام تتطلب تفويضاً صريحاً من المدرب للمتابعة بفحص قديم. في حال عدم تفعيل التفويض سيرفض الخادم الطلب."
                          : "Backend domain policies reject stale assessments by default unless the coach explicitly authorizes the override."}
                      </p>
                      <label className="flex items-center gap-2 text-xs font-semibold text-[#E5E9EF] cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          className="rounded border-[#343B46] text-[#D6A85F] focus:ring-[#D6A85F]"
                          checked={proceedWithStale}
                          onChange={(e) => setProceedWithStale(e.target.checked)}
                        />
                        <span>{isRtl ? "أوافق كمدرب على تجاوز الفحص القديم (proceedWithStaleAssessment)" : "Authorize Stale Assessment Override (proceedWithStaleAssessment)"}</span>
                      </label>
                    </div>
                  )}

                  {/* Multipliers */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "معامل النشاط (Activity Factor) *" : "Activity Factor *"}
                      </label>
                      <select
                        className="w-full rounded-xl border border-[#343B46] bg-[#090B10] px-3 py-2 text-sm text-[#E5E9EF] focus:border-[#D6A85F] focus:outline-none transition-colors"
                        value={activityFactor}
                        onChange={(e) => setActivityFactor(e.target.value)}
                        required
                      >
                        <option value="1.2">{isRtl ? "1.2 - قليل الحركة (مكتبي)" : "1.2 - Sedentary"}</option>
                        <option value="1.375">{isRtl ? "1.375 - نشاط خفيف (1-3 أيام)" : "1.375 - Light (1-3 days)"}</option>
                        <option value="1.5">{isRtl ? "1.5 - نشاط متوسط (3-5 أيام)" : "1.5 - Moderate (3-5 days)"}</option>
                        <option value="1.725">{isRtl ? "1.725 - نشاط عالي (6-7 أيام)" : "1.725 - Heavy (6-7 days)"}</option>
                        <option value="1.9">{isRtl ? "1.9 - نشاط شاق جداً" : "1.9 - Very Heavy / Athlete"}</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "تعديل الهدف % (-30 إلى +30) *" : "Goal Adjustment % (-30 to +30) *"}
                      </label>
                      <Input
                        type="number"
                        step="1"
                        min="-30"
                        max="30"
                        value={goalAdjustment}
                        onChange={(e) => setGoalAdjustment(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "البروتين جم/كجم (1.0 إلى 3.0) *" : "Protein Factor g/kg (1.0 - 3.0) *"}
                      </label>
                      <Input
                        type="number"
                        step="0.1"
                        min="1.0"
                        max="3.0"
                        value={proteinFactor}
                        onChange={(e) => setProteinFactor(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "الدهون جم/كجم (0.3 إلى 2.0) *" : "Fat Factor g/kg (0.3 - 2.0) *"}
                      </label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0.3"
                        max="2.0"
                        value={fatFactor}
                        onChange={(e) => setFatFactor(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setModalOpen(false)} disabled={isSubmitting}>
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={isSubmitting} isLoading={isSubmitting}>
                      {isRtl ? "احتساب وتوليد السعرات" : "Calculate & Generate"}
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
