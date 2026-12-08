"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  Dumbbell,
  PlusCircle,
  Calendar,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  X,
  User,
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
  createCoachingPlan,
  activateCoachingPlan,
  cancelCoachingPlan,
} from "@/lib/api/coach";
import { getCoachTrainees, CoachTraineeRelationshipItem } from "@/lib/api/relationships";
import { CoachingPlan } from "@/types/trainee";

export default function CoachWorkoutsPage() {
  const { user } = useAuth();
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  const [isLoading, setIsLoading] = useState(true);
  const [, startTransition] = useTransition();

  const [plans, setPlans] = useState<CoachingPlan[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Create Plan Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formTraineeId, setFormTraineeId] = useState("");
  const [formStartDate, setFormStartDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [formEndDate, setFormEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split("T")[0];
  });
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Searchable Trainee Selector State
  const [authorizedTrainees, setAuthorizedTrainees] = useState<CoachTraineeRelationshipItem[]>([]);
  const [loadingTrainees, setLoadingTrainees] = useState(false);
  const [traineesError, setTraineesError] = useState<string | null>(null);
  const [traineeSearch, setTraineeSearch] = useState("");
  const [selectedTrainee, setSelectedTrainee] = useState<CoachTraineeRelationshipItem | null>(null);

  async function loadAuthorizedTrainees() {
    if (!user?.id) return;
    setLoadingTrainees(true);
    setTraineesError(null);
    try {
      const coachId = Number(user.id);
      const list = await getCoachTrainees(coachId);
      setAuthorizedTrainees(Array.isArray(list) ? list : []);
    } catch (err: any) {
      setTraineesError(
        err.message || (isRtl ? "فشل تحميل قائمة الرياضيين المصرح لهم." : "Failed to load authorized athletes.")
      );
    } finally {
      setLoadingTrainees(false);
    }
  }

  function handleOpenCreateModal() {
    setModalOpen(true);
    setFormError("");
    setTraineeSearch("");
    loadAuthorizedTrainees();
  }

  const filteredAuthorizedTrainees = authorizedTrainees.filter((t) => {
    const q = traineeSearch.toLowerCase().trim();
    if (!q) return true;
    const nameMatch = t.traineeName?.toLowerCase().includes(q);
    const emailMatch = t.traineeEmail?.toLowerCase().includes(q);
    const idMatch = t.traineeId?.toString().includes(q);
    return Boolean(nameMatch || emailMatch || idMatch);
  });

  async function loadData() {
    try {
      const data = await getCoachPlans();
      setPlans(data);
    } catch (err) {
      console.error("Failed to load coach plans:", err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    startTransition(() => {
      loadData();
    });
  }, []);

  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    const tId = parseInt(formTraineeId, 10);
    if (isNaN(tId) || tId <= 0) {
      setFormError(isRtl ? "معرف الرياضي (Trainee ID) يجب أن يكون رقماً صحيحاً." : "Valid numeric Trainee ID is required.");
      return;
    }
    if (!formName.trim()) {
      setFormError(isRtl ? "اسم الخطة مطلوب." : "Plan name is required.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      await createCoachingPlan({
        name: formName.trim(),
        description: formDescription.trim() || undefined,
        traineeId: tId,
        startDate: formStartDate,
        endDate: formEndDate,
      });

      setModalOpen(false);
      setFormName("");
      setFormDescription("");
      setFormTraineeId("");
      setSelectedTrainee(null);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create coaching plan";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleActivate(planId: number) {
    try {
      await activateCoachingPlan(planId);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to activate plan";
      alert(msg);
    }
  }

  async function handleCancel(planId: number) {
    if (!confirm(isRtl ? "هل أنت متأكد من إلغاء هذه الخطة التدريبية؟" : "Are you sure you want to cancel this plan?")) {
      return;
    }
    try {
      await cancelCoachingPlan(planId);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to cancel plan";
      alert(msg);
    }
  }

  const filteredPlans = plans.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.traineeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.traineeId.toString().includes(searchQuery);

    if (statusFilter === "ACTIVE") return matchesSearch && p.status === 1;
    if (statusFilter === "DRAFT") return matchesSearch && p.status === 0;
    if (statusFilter === "CANCELLED") return matchesSearch && p.status === 2;
    return matchesSearch;
  });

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
                  {isRtl ? "إدارة التدريب" : "Workout Management"}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {plans.length} {isRtl ? "خطط تدريب" : "Coaching Plans"}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
                {isRtl ? "البرامج والخطط التدريبية" : "Coaching Workout Programs"}
              </h1>
              <p className="text-sm text-[#929BA8]">
                {isRtl
                  ? "إنشاء الخطط التدريبية للرياضيين، وجدولة أيام التمرين، وتعيين المجموعات والتكرارات، وتفعيل البرامج."
                  : "Design progressive overload coaching plans, add training days and exercises, prescribe sets, and activate programs."}
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenCreateModal}
              leftIcon={<PlusCircle className="w-4 h-4" />}
            >
              {isRtl ? "خطة تدريبية جديدة" : "New Coaching Plan"}
            </Button>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="max-w-md w-full">
              <Input
                placeholder={isRtl ? "بحث باسم الخطة أو المتدرب..." : "Search by plan or athlete name/ID..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="w-4 h-4 text-[#929BA8]" />}
              />
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {["ALL", "ACTIVE", "DRAFT", "CANCELLED"].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    statusFilter === st
                      ? "bg-[#222833] text-[#D6A85F] border border-[#D6A85F]/40 shadow-sm"
                      : "bg-[#171B23] text-[#929BA8] border border-[#343B46] hover:text-[#E5E9EF]"
                  }`}
                >
                  {st === "ALL" && (isRtl ? "الكل" : "All")}
                  {st === "ACTIVE" && (isRtl ? "النشطة" : "Active")}
                  {st === "DRAFT" && (isRtl ? "المسودات" : "Drafts")}
                  {st === "CANCELLED" && (isRtl ? "الملغاة" : "Cancelled")}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p className="text-sm text-[#929BA8]">
                {isRtl ? "جاري تحميل الخطط التدريبية..." : "Loading coaching plans..."}
              </p>
            </div>
          ) : filteredPlans.length === 0 ? (
            <Card className="bg-[#171B23] border-[#343B46] text-center p-12">
              <Dumbbell className="w-12 h-12 text-[#929BA8] mx-auto opacity-40 mb-3" />
              <h3 className="text-lg font-bold text-[#E5E9EF]">
                {isRtl ? "لم يتم العثور على خطط تدريبية" : "No Workout Plans Found"}
              </h3>
              <p className="text-sm text-[#929BA8] max-w-md mx-auto mt-1 mb-6">
                {isRtl
                  ? "ابدأ بتصميم برنامج تدريبي مخصص لأحد الرياضيين مع تحديد أيام التمرين والتمارين المناسبة."
                  : "Begin by designing a custom coaching block for an athlete with prescribed days and targeted sets."}
              </p>
              <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                {isRtl ? "إنشاء أول خطة" : "Create First Plan"}
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredPlans.map((plan) => {
                const statusBadge =
                  plan.status === 1 ? (
                    <Badge variant="success" size="sm">
                      {isRtl ? "نشطة" : "Active"}
                    </Badge>
                  ) : plan.status === 0 ? (
                    <Badge variant="neutral" size="sm">
                      {isRtl ? "مسودة" : "Draft"}
                    </Badge>
                  ) : (
                    <Badge variant="danger" size="sm">
                      {isRtl ? "ملغاة" : "Cancelled"}
                    </Badge>
                  );

                return (
                  <Card
                    key={plan.id}
                    className="bg-[#171B23] border-[#343B46] hover:border-[#D6A85F]/50 transition-all flex flex-col justify-between text-start"
                  >
                    <CardHeader className="p-5 pb-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] shrink-0">
                          <Dumbbell className="w-5 h-5" />
                        </div>
                        {statusBadge}
                      </div>

                      <CardTitle className="text-lg font-bold text-[#E5E9EF] mt-3">
                        {plan.name}
                      </CardTitle>
                      <CardDescription className="text-xs text-[#929BA8] line-clamp-2 mt-1">
                        {plan.description || (isRtl ? "خطة تدريبية متخصصة" : "Structured periodization program")}
                      </CardDescription>

                      <div className="pt-3 mt-3 border-t border-[#343B46]/60 space-y-1.5 text-xs text-[#929BA8]">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-[#D6A85F]" />
                            <span>{isRtl ? "الرياضي:" : "Athlete:"}</span>
                          </span>
                          <span className="text-[#E5E9EF] font-semibold">
                            {plan.traineeName || `ID: #${plan.traineeId}`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{isRtl ? "المدة:" : "Duration:"}</span>
                          </span>
                          <span>
                            {plan.startDate} → {plan.endDate}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>{isRtl ? "أيام التمرين:" : "Prescribed Days:"}</span>
                          <span className="text-[#D6A85F] font-bold">{plan.daysCount}</span>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="p-5 pt-3 border-t border-[#343B46]/60 flex items-center justify-between gap-2">
                      <Link href={`/coach/workouts/${plan.id}`} className="flex-1">
                        <Button variant="primary" size="sm" className="w-full">
                          {isRtl ? "الأيام والتمارين" : "Plan & Exercises"}
                          <Chevron className="w-3.5 h-3.5 ms-1" />
                        </Button>
                      </Link>

                      {plan.status === 0 && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleActivate(plan.id)}
                          title="Activate Plan"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        </Button>
                      )}

                      {plan.status === 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCancel(plan.id)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                          title="Cancel Plan"
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Create Plan Modal */}
          {modalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <div className="w-full max-w-lg rounded-2xl border border-[#343B46] bg-[#171B23] p-6 shadow-2xl space-y-5 text-start animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <h3 className="text-lg font-bold text-[#E5E9EF] flex items-center gap-2">
                    <Dumbbell className="w-5 h-5 text-[#D6A85F]" />
                    <span>{isRtl ? "تصميم برنامج تدريبي جديد" : "New Coaching Workout Plan"}</span>
                  </h3>
                  <button
                    onClick={() => setModalOpen(false)}
                    className="p-1 rounded-lg text-[#929BA8] hover:text-[#E5E9EF]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleCreatePlan} className="space-y-4">
                  {/* Searchable Authorized Trainee Selector */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#E5E9EF] flex items-center justify-between">
                      <span>{isRtl ? "اختيار الرياضي المشرف عليه *" : "Select Assigned Athlete *"}</span>
                      {selectedTrainee && (
                        <span className="text-[10px] text-[#D6A85F] font-normal">
                          {isRtl ? "تم الاختيار" : "Selected"}
                        </span>
                      )}
                    </label>

                    {selectedTrainee ? (
                      <div className="p-3.5 rounded-xl bg-[#222833] border border-[#D6A85F]/50 flex items-center justify-between gap-3 animate-in fade-in duration-150">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-[#D6A85F]/10 border border-[#D6A85F]/30 flex items-center justify-center text-[#D6A85F] font-bold text-xs shrink-0">
                            {(selectedTrainee.traineeName || "A").charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-sm text-[#E5E9EF] truncate">
                                {selectedTrainee.traineeName}
                              </span>
                              <Badge variant="champagne" size="sm">
                                ID: #{selectedTrainee.traineeId}
                              </Badge>
                            </div>
                            <span className="text-xs text-[#9FA8B6] truncate block">
                              {selectedTrainee.traineeEmail}
                            </span>
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedTrainee(null);
                            setFormTraineeId("");
      setSelectedTrainee(null);
                          }}
                          className="border-[#343B46] text-xs hover:border-red-500/50 hover:text-red-400 shrink-0 cursor-pointer"
                        >
                          {isRtl ? "تغيير" : "Change"}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="relative">
                          <Search className="w-4 h-4 text-[#9FA8B6] absolute top-3 start-3 pointer-events-none" />
                          <Input
                            type="text"
                            placeholder={
                              isRtl
                                ? "ابحث باسم الرياضي أو البريد الإلكتروني..."
                                : "Search assigned athletes by name or email..."
                            }
                            value={traineeSearch}
                            onChange={(e) => setTraineeSearch(e.target.value)}
                            className="ps-9 bg-[#090B10] border-[#343B46]"
                          />
                        </div>

                        {loadingTrainees ? (
                          <div className="py-4 flex items-center justify-center gap-2 text-xs text-[#9FA8B6]">
                            <Spinner size="sm" className="text-[#D6A85F]" />
                            <span>{isRtl ? "جاري تحميل الرياضيين المصرح لهم..." : "Loading authorized athletes..."}</span>
                          </div>
                        ) : traineesError ? (
                          <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-300 text-xs">
                            {traineesError}
                          </div>
                        ) : authorizedTrainees.length === 0 ? (
                          <div className="p-4 rounded-xl bg-[#090B10] border border-[#343B46] text-center text-xs text-[#9FA8B6] space-y-1">
                            <p className="font-semibold text-[#E5E9EF]">
                              {isRtl ? "لا يوجد رياضيون نشطون تحت إشرافك حالياً" : "No active athletes currently assigned"}
                            </p>
                            <p>
                              {isRtl
                                ? "يمكنك قبول طلبات التدريب الواردة في قسم 'الطلبات' أولاً لتتمكن من إنشاء خطط تدريبية لهم."
                                : "Accept pending coaching requests in the Requests tab to start creating workout plans for athletes."}
                            </p>
                          </div>
                        ) : filteredAuthorizedTrainees.length === 0 ? (
                          <div className="p-3 rounded-lg bg-[#090B10] border border-[#343B46] text-center text-xs text-[#9FA8B6]">
                            {isRtl ? "لا توجد نتائج مطابقة للبحث." : "No assigned athletes match your search."}
                          </div>
                        ) : (
                          <div className="max-h-44 overflow-y-auto space-y-1 rounded-xl border border-[#343B46] p-1.5 bg-[#090B10]">
                            {filteredAuthorizedTrainees.map((t) => (
                              <div
                                key={t.traineeId}
                                onClick={() => {
                                  setSelectedTrainee(t);
                                  setFormTraineeId(t.traineeId.toString());
                                  setFormError("");
                                }}
                                className="p-2.5 rounded-lg hover:bg-[#222833] cursor-pointer transition-colors flex items-center justify-between text-xs"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-lg bg-[#171B23] border border-[#343B46] flex items-center justify-center text-[#D6A85F] font-bold text-xs shrink-0">
                                    {(t.traineeName || "A").charAt(0).toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <span className="font-bold text-[#E5E9EF] block truncate">{t.traineeName}</span>
                                    <span className="text-[11px] text-[#9FA8B6] block truncate">{t.traineeEmail}</span>
                                  </div>
                                </div>
                                <div className="text-end shrink-0 ms-2">
                                  <Badge variant="neutral" className="text-[10px] border-[#343B46]">
                                    ID: #{t.traineeId}
                                  </Badge>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#E5E9EF]">
                      {isRtl ? "اسم الخطة التدريبية *" : "Plan Name *"}
                    </label>
                    <Input
                      placeholder={isRtl ? "مثال: Hypertrophy Phase 1" : "e.g. Hypertrophy Phase 1"}
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#E5E9EF]">
                      {isRtl ? "الوصف والأهداف" : "Program Description & Goals"}
                    </label>
                    <textarea
                      rows={2}
                      className="w-full rounded-xl border border-[#343B46] bg-[#090B10] px-3.5 py-2.5 text-sm text-[#E5E9EF] placeholder-[#929BA8] focus:border-[#D6A85F] focus:outline-none transition-colors"
                      placeholder={isRtl ? "أهداف البلوك التدريبي..." : "Block objectives, target frequency..."}
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "تاريخ البدء *" : "Start Date *"}
                      </label>
                      <Input
                        type="date"
                        value={formStartDate}
                        onChange={(e) => setFormStartDate(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#E5E9EF]">
                        {isRtl ? "تاريخ الانتهاء *" : "End Date *"}
                      </label>
                      <Input
                        type="date"
                        value={formEndDate}
                        onChange={(e) => setFormEndDate(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setModalOpen(false)}
                      disabled={isSubmitting}
                    >
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={isSubmitting}
                      isLoading={isSubmitting}
                    >
                      {isRtl ? "إنشاء الخطة" : "Create Plan"}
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
