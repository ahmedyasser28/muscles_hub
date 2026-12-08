"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Scale,
  PlusCircle,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  Edit2,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  getCoachPlans,
  getTraineeAssessments,
  createInBodyAssessment,
  updateInBodyAssessment,
} from "@/lib/api/coach";
import { InBodyAssessment } from "@/types/trainee";
import { AssignedTrainee, CreateInBodyAssessmentPayload } from "@/types/coach";

export default function CoachAssessmentsPage() {
  const searchParams = useSearchParams();
  const initialTraineeId = searchParams.get("traineeId");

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
  const [assessments, setAssessments] = useState<InBodyAssessment[]>([]);
  const [loadingAssessments, setLoadingAssessments] = useState(false);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState<InBodyAssessment | null>(null);
  const [formTraineeId, setFormTraineeId] = useState<string>(initialTraineeId || "");
  const [formWeight, setFormWeight] = useState("80.0");
  const [formBodyFat, setFormBodyFat] = useState("15.0");
  const [formMuscleMass, setFormMuscleMass] = useState("38.0");
  const [formBmi, setFormBmi] = useState("24.5");
  const [formVisceralFat, setFormVisceralFat] = useState("4");
  const [formWater, setFormWater] = useState("46.0");
  const [formBmr, setFormBmr] = useState("1820");
  const [formMeasuredAt, setFormMeasuredAt] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  async function loadTraineeAssessments(tId: number) {
    setLoadingAssessments(true);
    try {
      const data = await getTraineeAssessments(tId);
      setAssessments(data);
    } catch (err) {
      console.error("Failed to load assessments:", err);
      setAssessments([]);
    } finally {
      setLoadingAssessments(false);
    }
  }

  useEffect(() => {
    if (selectedTraineeId) {
      startTransition(() => {
        loadTraineeAssessments(selectedTraineeId);
      });
    }
  }, [selectedTraineeId]);

  function handleOpenCreate() {
    setEditingAssessment(null);
    setFormTraineeId(selectedTraineeId ? selectedTraineeId.toString() : "");
    setFormWeight("80.0");
    setFormBodyFat("15.0");
    setFormMuscleMass("38.0");
    setFormBmi("24.5");
    setFormVisceralFat("4");
    setFormWater("46.0");
    setFormBmr("1820");
    setFormMeasuredAt(new Date().toISOString().slice(0, 16));
    setFormError("");
    setModalOpen(true);
  }

  function handleOpenEdit(item: InBodyAssessment) {
    setEditingAssessment(item);
    setFormTraineeId(item.traineeId.toString());
    setFormWeight(item.weightKg.toString());
    setFormBodyFat(item.bodyFatPercentage?.toString() || "");
    setFormMuscleMass(item.skeletalMuscleMassKg?.toString() || "");
    setFormBmi(item.bmi?.toString() || "");
    setFormVisceralFat(item.visceralFatScore?.toString() || "");
    setFormWater(item.totalBodyWaterKg?.toString() || "");
    setFormBmr(item.deviceReportedBmrKcal?.toString() || "");
    setFormMeasuredAt(new Date(item.measuredAtUtc).toISOString().slice(0, 16));
    setFormError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const tId = parseInt(formTraineeId, 10);
    if (isNaN(tId) || tId <= 0) {
      setFormError(isRtl ? "معرف الرياضي مطلوب." : "Valid Trainee ID is required.");
      return;
    }
    const weight = parseFloat(formWeight);
    if (isNaN(weight) || weight <= 0) {
      setFormError(isRtl ? "وزن الجسم مطلوب." : "Valid weight is required.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    const payload: CreateInBodyAssessmentPayload = {
      weightKg: weight,
      bodyFatPercentage: formBodyFat ? parseFloat(formBodyFat) : undefined,
      skeletalMuscleMassKg: formMuscleMass ? parseFloat(formMuscleMass) : undefined,
      bmi: formBmi ? parseFloat(formBmi) : undefined,
      visceralFatScore: formVisceralFat ? parseFloat(formVisceralFat) : undefined,
      totalBodyWaterKg: formWater ? parseFloat(formWater) : undefined,
      deviceReportedBmrKcal: formBmr ? parseFloat(formBmr) : undefined,
      measuredAtUtc: new Date(formMeasuredAt).toISOString(),
    };

    try {
      if (editingAssessment) {
        await updateInBodyAssessment(tId, editingAssessment.id, payload);
      } else {
        await createInBodyAssessment(tId, payload);
      }
      setModalOpen(false);
      await loadTraineeAssessments(tId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record InBody assessment";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  function isScanStale(measuredAt: string): boolean {
    const scanDate = new Date(measuredAt).getTime();
    const daysOld = (nowTime - scanDate) / (1000 * 3600 * 24);
    return daysOld > 60;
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
                  {isRtl ? "التشخيص الغذائي" : "InBody Biometrics"}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {isRtl ? "صلاحية المدرب الحصرية" : "Coach-Only Authoring"}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
                {isRtl ? "فحوصات وتكوين الجسم InBody" : "InBody Diagnostic Assessments"}
              </h1>
              <p className="text-sm text-[#929BA8]">
                {isRtl
                  ? "تسجيل قياسات جهاز InBody للرياضيين، وتحديث التشخيص، وفحص صلاحية القياسات (60 يوماً) قبل احتساب السعرات."
                  : "Record and correct InBody bioelectrical impedance scans, review composition history, and verify freshness for caloric equations."}
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenCreate}
              leftIcon={<PlusCircle className="w-4 h-4" />}
            >
              {isRtl ? "تسجيل فحص InBody جديد" : "Record InBody Scan"}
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

          {isLoading || loadingAssessments ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p className="text-sm text-[#929BA8]">
                {isRtl ? "جاري تحميل سجل الفحوصات..." : "Loading InBody scans from .NET API..."}
              </p>
            </div>
          ) : assessments.length === 0 ? (
            <Card className="bg-[#171B23] border-[#343B46] text-center p-12">
              <Scale className="w-12 h-12 text-[#929BA8] mx-auto opacity-40 mb-3" />
              <h3 className="text-lg font-bold text-[#E5E9EF]">
                {isRtl ? "لا توجد فحوصات مسجلة لهذا الرياضي" : "No InBody Scans Recorded"}
              </h3>
              <p className="text-sm text-[#929BA8] max-w-md mx-auto mt-1 mb-6">
                {isRtl
                  ? "قم بتسجيل أول قياس InBody للرياضي لبدء حساب معدل الحرق والسعرات المستهدفة."
                  : "Record the initial InBody diagnostic scan to unlock caloric calculations and targeted meal planning."}
              </p>
              <Button variant="primary" size="sm" onClick={handleOpenCreate}>
                {isRtl ? "تسجيل أول فحص" : "Record First Scan"}
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {assessments.map((scan) => {
                const stale = isScanStale(scan.measuredAtUtc);
                return (
                  <Card
                    key={scan.id}
                    className="bg-[#171B23] border-[#343B46] hover:border-[#D6A85F]/50 transition-all flex flex-col justify-between text-start"
                  >
                    <CardHeader className="p-5 pb-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F]">
                            <Scale className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[11px] text-[#929BA8] block">
                              {new Date(scan.measuredAtUtc).toLocaleDateString()}
                            </span>
                            <CardTitle className="text-base font-bold text-[#E5E9EF]">
                              {scan.weightKg} kg
                            </CardTitle>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {stale ? (
                            <Badge variant="danger" size="sm">
                              {isRtl ? "قديم (>60 يوم)" : "Stale (>60d)"}
                            </Badge>
                          ) : (
                            <Badge variant="success" size="sm">
                              {isRtl ? "ساري المفعول" : "Fresh (<60d)"}
                            </Badge>
                          )}
                          <button
                            onClick={() => handleOpenEdit(scan)}
                            className="p-1 rounded-lg text-[#929BA8] hover:text-[#D6A85F] hover:bg-[#222833]"
                            title="Edit / Correct Scan"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Biometric Breakdown Grid */}
                      <div className="grid grid-cols-2 gap-2.5 pt-4 mt-2 border-t border-[#343B46]/60 text-xs">
                        <div className="p-2 rounded-lg bg-[#222833]/50 border border-[#343B46]/60">
                          <span className="text-[10px] text-[#929BA8] block">{isRtl ? "نسبة الدهون" : "Body Fat %"}</span>
                          <span className="text-[#D6A85F] font-bold">{scan.bodyFatPercentage ?? "-"}%</span>
                        </div>
                        <div className="p-2 rounded-lg bg-[#222833]/50 border border-[#343B46]/60">
                          <span className="text-[10px] text-[#929BA8] block">{isRtl ? "كتلة العضلات" : "Muscle Mass"}</span>
                          <span className="text-[#E5E9EF] font-bold">{scan.skeletalMuscleMassKg ?? "-"} kg</span>
                        </div>
                        <div className="p-2 rounded-lg bg-[#222833]/50 border border-[#343B46]/60">
                          <span className="text-[10px] text-[#929BA8] block">{isRtl ? "مؤشر الكتلة BMI" : "BMI"}</span>
                          <span className="text-[#E5E9EF] font-bold">{scan.bmi ?? "-"}</span>
                        </div>
                        <div className="p-2 rounded-lg bg-[#222833]/50 border border-[#343B46]/60">
                          <span className="text-[10px] text-[#929BA8] block">{isRtl ? "معدل BMR" : "BMR Device"}</span>
                          <span className="text-[#E5E9EF] font-bold">{scan.deviceReportedBmrKcal ?? "-"} kcal</span>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="p-5 pt-3 border-t border-[#343B46]/60 flex items-center justify-between">
                      <span className="text-[11px] text-[#929BA8]">Scan ID: #{scan.id}</span>
                      <Link href={`/coach/nutrition/calculations?traineeId=${scan.traineeId}&scanId=${scan.id}`}>
                        <Button variant="primary" size="sm" className="text-xs">
                          {isRtl ? "حساب السعرات من هذا الفحص" : "Calculate Nutrition"}
                          <Chevron className="w-3.5 h-3.5 ms-1" />
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Record / Edit Modal */}
          {modalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <div className="w-full max-w-xl rounded-2xl border border-[#343B46] bg-[#171B23] p-6 shadow-2xl space-y-5 text-start animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <h3 className="text-lg font-bold text-[#E5E9EF] flex items-center gap-2">
                    <Scale className="w-5 h-5 text-[#D6A85F]" />
                    <span>
                      {editingAssessment
                        ? isRtl ? "تصحيح فحص InBody" : "Correct InBody Assessment"
                        : isRtl ? "تسجيل قياس InBody جديد" : "Record New InBody Scan"}
                    </span>
                  </h3>
                  <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-[#929BA8] hover:text-[#E5E9EF]">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "معرف الرياضي (Trainee ID) *" : "Trainee User ID *"}
                      </label>
                      <Input
                        type="number"
                        value={formTraineeId}
                        onChange={(e) => setFormTraineeId(e.target.value)}
                        required
                        disabled={!!editingAssessment}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "تاريخ ووقت القياس *" : "Measurement Timestamp *"}
                      </label>
                      <Input
                        type="datetime-local"
                        value={formMeasuredAt}
                        onChange={(e) => setFormMeasuredAt(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "الوزن (كجم) *" : "Weight (kg) *"}
                      </label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formWeight}
                        onChange={(e) => setFormWeight(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "نسبة الدهون %" : "Body Fat %"}
                      </label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formBodyFat}
                        onChange={(e) => setFormBodyFat(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "العضلات (كجم)" : "SMM (kg)"}
                      </label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formMuscleMass}
                        onChange={(e) => setFormMuscleMass(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "مؤشر الكتلة BMI" : "BMI"}
                      </label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formBmi}
                        onChange={(e) => setFormBmi(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "الدهون الحشوية" : "Visceral Fat"}
                      </label>
                      <Input
                        type="number"
                        step="1"
                        value={formVisceralFat}
                        onChange={(e) => setFormVisceralFat(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "الماء الكلي (كجم)" : "TBW (kg)"}
                      </label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formWater}
                        onChange={(e) => setFormWater(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#E5E9EF]">
                      {isRtl ? "معدل الحرق الأساسي المسجل بالجهاز (BMR kcal) *" : "Device Reported BMR (kcal) *"}
                    </label>
                    <Input
                      type="number"
                      step="1"
                      placeholder="e.g. 1820"
                      value={formBmr}
                      onChange={(e) => setFormBmr(e.target.value)}
                      required
                    />
                    <p className="text-[10px] text-[#929BA8]">
                      {isRtl
                        ? "يستخدم المحرك الحسابي BMR المسجل من جهاز InBody لحساب TDEE بدقة عالية."
                        : "Required by .NET NutritionCalculator to derive authoritative TDEE."}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setModalOpen(false)} disabled={isSubmitting}>
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={isSubmitting} isLoading={isSubmitting}>
                      {editingAssessment
                        ? isRtl ? "حفظ التصحيح" : "Save Corrections"
                        : isRtl ? "تسجيل الفحص" : "Record Scan"}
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
