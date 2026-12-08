"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Send,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import {
  getAvailableCoaches,
  getMyPendingRequest,
  cancelAssignmentRequest,
  submitAssignmentRequest,
  getActiveCoachForTrainee,
  CoachDirectoryItem,
  AssignmentRequestItem,
  CoachTraineeRelationshipItem,
} from "@/lib/api/relationships";

export default function TraineeCoachesPage() {
  const { direction } = useLanguage();
  const { user } = useAuth();
  const isRtl = direction === "rtl";
  const Arrow = isRtl ? ArrowLeft : ArrowRight;

  const [isLoading, setIsLoading] = useState(true);
  const [coaches, setCoaches] = useState<CoachDirectoryItem[]>([]);
  const [pendingRequest, setPendingRequest] = useState<AssignmentRequestItem | null>(null);
  const [activeCoach, setActiveCoach] = useState<CoachTraineeRelationshipItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Request Modal State
  const [selectedCoach, setSelectedCoach] = useState<CoachDirectoryItem | null>(null);
  const [requestNotes, setRequestNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function loadData() {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [coachList, pending, currentActive] = await Promise.all([
        getAvailableCoaches().catch(() => []),
        getMyPendingRequest().catch(() => null),
        user?.id ? getActiveCoachForTrainee(Number(user.id)).catch(() => null) : Promise.resolve(null),
      ]);
      setCoaches(coachList || []);

      // A pending request is only valid if it has a positive ID and is actually in Pending status
      const isRealPending = Boolean(
        pending &&
        pending.id &&
        (pending.status === "Pending" || (pending.status as any) === 0)
      );
      setPendingRequest(isRealPending ? pending : null);

      // Active coach relationship is only valid if it has positive IDs and Active status
      const isRealActive = Boolean(
        currentActive &&
        currentActive.id &&
        currentActive.coachId &&
        (currentActive.status === "Active" || (currentActive.status as any) === 0)
      );
      setActiveCoach(isRealActive ? currentActive : null);
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل تحميل قائمة المدربين." : "Failed to load coaches list."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [user]);

  async function handleCancelRequest() {
    if (!pendingRequest) return;
    if (!confirm(isRtl ? "هل أنت متأكد من إلغاء طلب الانضمام؟" : "Are you sure you want to cancel this request?")) return;

    try {
      await cancelAssignmentRequest(pendingRequest.id);
      setSuccessMsg(isRtl ? "تم إلغاء الطلب بنجاح." : "Request cancelled successfully.");
      setPendingRequest(null);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل إلغاء الطلب." : "Failed to cancel request."));
    }
  }

  async function handleSendRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCoach) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await submitAssignmentRequest(selectedCoach.id, requestNotes);
      setSuccessMsg(
        isRtl
          ? `تم إرسال طلبك بنجاح إلى المدرب ${selectedCoach.fullName}. في انتظار الرد.`
          : `Assignment request successfully sent to Coach ${selectedCoach.fullName}. Awaiting response.`
      );
      setSelectedCoach(null);
      setRequestNotes("");
      setPendingRequest(res);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل إرسال الطلب." : "Failed to send assignment request."));
    } finally {
      setIsSubmitting(false);
    }
  }

  // Safe formatting helpers for pending request
  function formatSafeDate(dateVal?: string | Date | null): string {
    if (!dateVal) return "—";
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(isRtl ? "ar-EG" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  const coachDisplayName =
    pendingRequest?.coachName ||
    (pendingRequest as any)?.CoachName ||
    (pendingRequest as any)?.coach?.fullName ||
    pendingRequest?.coachEmail ||
    (pendingRequest as any)?.CoachEmail ||
    (isRtl ? "المدرب المختار" : "Selected Coach");

  const rawCreatedAt =
    pendingRequest?.createdAtUtc ||
    (pendingRequest as any)?.CreatedAtUtc ||
    (pendingRequest as any)?.createdAt;

  const rawStatus =
    (pendingRequest as any)?.status !== undefined
      ? (pendingRequest as any)?.status
      : (pendingRequest as any)?.Status;

  const rawType =
    (pendingRequest as any)?.requestType !== undefined
      ? (pendingRequest as any)?.requestType
      : (pendingRequest as any)?.RequestType;

  const isPendingStatus =
    rawStatus === "Pending" || rawStatus === 0 || rawStatus === "0" || rawStatus === undefined;
  const isTransferType =
    rawType === "CoachChange" || rawType === 1 || rawType === "1";

  const statusLabel = isPendingStatus
    ? isRtl
      ? "قيد الانتظار"
      : "Pending Review"
    : rawStatus === "Accepted" || rawStatus === 1
    ? isRtl
      ? "مقبول"
      : "Accepted"
    : rawStatus === "Rejected" || rawStatus === 2
    ? isRtl
      ? "مرفوض"
      : "Rejected"
    : rawStatus === "Cancelled" || rawStatus === 3
    ? isRtl
      ? "ملغى"
      : "Cancelled"
    : String(rawStatus || (isRtl ? "قيد الانتظار" : "Pending"));

  const typeLabel = isTransferType
    ? isRtl
      ? "طلب تغيير مدرب"
      : "Coach Transfer"
    : isRtl
    ? "طلب تدريب جديد"
    : "Initial Assignment";

  // Deduplicate coaches by id to prevent duplicate cards
  const uniqueCoaches = Array.from(
    new Map((coaches || []).filter((c) => c && c.id).map((c) => [c.id, c])).values()
  );

  const filteredCoaches = uniqueCoaches.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const nameMatch = c.fullName?.toLowerCase().includes(q);
    const specMatch = c.specialty?.toLowerCase().includes(q);
    const emailMatch = c.email?.toLowerCase().includes(q);
    return Boolean(nameMatch || specMatch || emailMatch);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#343B46] pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E5E9EF] flex items-center gap-3">
            <Users className="w-8 h-8 text-[#D6A85F]" />
            {isRtl ? "دليل المدربين المعتمدين" : "Certified Coaches Directory"}
          </h1>
          <p className="text-sm text-[#9FA8B6] mt-1">
            {isRtl
              ? "تصفح نخبة المدربين المعتمدين، واطلب التدريب أو تقدم بطلب تغيير المدرب."
              : "Discover certified coaches, view capacity & specialties, and submit coaching requests."}
          </p>
        </div>

        {activeCoach && (
          <Link href="/trainee/coach">
            <Button variant="outline" className="border-[#D6A85F]/40 text-[#D6A85F] hover:bg-[#D6A85F]/10">
              {isRtl ? "عرض مدربي الحالي" : "View My Current Coach"}
              <Arrow className="w-4 h-4 ms-2" />
            </Button>
          </Link>
        )}
      </div>

      {/* Alerts */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/50 text-red-200 text-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-red-400 hover:text-red-200 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/50 text-emerald-200 text-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-emerald-200 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pending Request Banner */}
      {pendingRequest && pendingRequest.id && (
        <div className="p-5 rounded-2xl bg-[#1A1F29] border border-[#D6A85F]/40 shadow-lg shadow-black/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#D6A85F]/10 border border-[#D6A85F]/30 flex items-center justify-center text-[#D6A85F] shrink-0 mt-0.5">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-[#E5E9EF] text-lg">
                  {isRtl ? "لديك طلب تدريب قيد الانتظار" : "Active Pending Assignment Request"}
                </span>
                <Badge variant={isPendingStatus ? "warning" : "neutral"}>
                  {statusLabel}
                </Badge>
                <Badge variant="neutral" className="border-[#343B46] text-[#9FA8B6]">
                  {typeLabel}
                </Badge>
              </div>
              <p className="text-sm text-[#9FA8B6] mt-1">
                {isRtl
                  ? `تم إرسال الطلب إلى المدرب ${coachDisplayName} بتاريخ ${formatSafeDate(rawCreatedAt)}.`
                  : `Submitted to Coach ${coachDisplayName} on ${formatSafeDate(rawCreatedAt)}.`}
              </p>
              {pendingRequest.notes && (
                <p className="text-xs text-[#6F7A8A] mt-1 italic">&ldquo;{pendingRequest.notes}&rdquo;</p>
              )}
            </div>
          </div>

          <Button
            variant="outline"
            onClick={handleCancelRequest}
            className="border-red-500/40 text-red-400 hover:bg-red-950/40 shrink-0 cursor-pointer"
          >
            <XCircle className="w-4 h-4 me-2" />
            {isRtl ? "إلغاء الطلب" : "Cancel Request"}
          </Button>
        </div>
      )}

      {/* Search Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-[#9FA8B6] absolute top-3.5 start-3.5 pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isRtl ? "ابحث باسم المدرب أو التخصص..." : "Search by coach name or specialty..."}
            className="ps-10 bg-[#141820] border-[#343B46] text-[#E5E9EF]"
          />
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-4 text-[#9FA8B6]">
          <Spinner size="lg" className="text-[#D6A85F]" />
          <p>{isRtl ? "جاري تحميل بيانات المدربين..." : "Loading certified coaches..."}</p>
        </div>
      ) : filteredCoaches.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#141820] border border-[#343B46] text-[#9FA8B6]">
          <Users className="w-12 h-12 mx-auto text-[#6F7A8A] mb-3" />
          <p className="text-lg font-medium">{isRtl ? "لا يوجد مدربون مطابقون للبحث." : "No coaches found."}</p>
        </div>
      ) : (
        /* Coach Directory Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCoaches.map((coach) => {
            const isCurrentCoach = activeCoach?.coachId === coach.id;
            const targetCoachId = pendingRequest?.coachId ?? (pendingRequest as any)?.CoachId;
            const isTargetOfPending = targetCoachId === coach.id;
            const isFull = !coach.isAvailable;

            return (
              <Card
                key={coach.id}
                className="bg-[#141820] border-[#343B46] hover:border-[#D6A85F]/50 transition-all duration-200 flex flex-col justify-between"
              >
                <CardHeader className="space-y-3 pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg font-bold text-[#E5E9EF]">{coach.fullName}</CardTitle>
                      <CardDescription className="text-xs text-[#9FA8B6] mt-0.5">{coach.email}</CardDescription>
                    </div>

                    {/* Capacity Badge */}
                    <div className="text-end shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          isFull
                            ? "bg-red-950/60 text-red-300 border border-red-500/30"
                            : "bg-emerald-950/60 text-emerald-300 border border-emerald-500/30"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${isFull ? "bg-red-400" : "bg-emerald-400"}`}
                        />
                        {coach.activeAthletesCount} / {coach.maxCapacity}
                      </span>
                    </div>
                  </div>

                  {coach.specialty && (
                    <div className="flex items-center gap-1.5 text-xs text-[#D6A85F]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{coach.specialty}</span>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="space-y-4 pt-0">
                  <p className="text-xs text-[#9FA8B6] line-clamp-3 min-h-[3rem]">
                    {coach.bio || (isRtl ? "مدرب معتمد في Muscles Hub." : "Certified Muscles Hub personal coach.")}
                  </p>

                  <div className="pt-2 border-t border-[#343B46]/60">
                    {isCurrentCoach ? (
                      <div className="w-full py-2 px-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-xs font-medium text-center flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        {isRtl ? "مدربك الحالي" : "Your Active Coach"}
                      </div>
                    ) : isTargetOfPending ? (
                      <div className="w-full py-2 px-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-300 text-xs font-medium text-center flex items-center justify-center gap-2">
                        <Clock className="w-4 h-4" />
                        {isRtl ? "الطلب قيد الانتظار" : "Request Pending"}
                      </div>
                    ) : isFull ? (
                      <Button disabled variant="outline" className="w-full text-xs border-[#343B46] text-[#6F7A8A]">
                        {isRtl ? "المدرب مكتمل السعة (30/30)" : "Coach Full (30/30)"}
                      </Button>
                    ) : (pendingRequest && pendingRequest.id) ? (
                      <Button
                        disabled
                        variant="outline"
                        className="w-full text-xs border-[#343B46] text-[#6F7A8A]"
                        title={isRtl ? "لديك طلب معلق بالفعل" : "You already have a pending request"}
                      >
                        {isRtl ? "لديك طلب معلق" : "Pending Request Active"}
                      </Button>
                    ) : (
                      <Button
                        onClick={() => setSelectedCoach(coach)}
                        className="w-full bg-[#D6A85F] hover:bg-[#c4974f] text-[#090B10] font-semibold text-xs cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5 me-2" />
                        {activeCoach
                          ? isRtl
                            ? "طلب نقل التدريب إليه"
                            : "Request Coach Transfer"
                          : isRtl
                          ? "طلب التدريب"
                          : "Request Coaching"}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Request Assignment Modal */}
      {selectedCoach && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141820] border border-[#343B46] rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-[#343B46] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#D6A85F]/10 border border-[#D6A85F]/30 flex items-center justify-center text-[#D6A85F]">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#E5E9EF]">
                    {activeCoach
                      ? isRtl
                        ? "طلب تغيير المدرب"
                        : "Request Coach Transfer"
                      : isRtl
                      ? "طلب تدريب جديد"
                      : "New Coaching Request"}
                  </h3>
                  <p className="text-xs text-[#9FA8B6]">
                    {isRtl
                      ? `إرسال طلب التدريب إلى: ${selectedCoach.fullName}`
                      : `Sending request to: ${selectedCoach.fullName}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCoach(null)}
                className="text-[#9FA8B6] hover:text-[#E5E9EF] p-1 rounded-lg hover:bg-[#222833] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeCoach && (
              <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-200 text-xs">
                <p className="font-semibold">
                  {isRtl ? "تنبيه تغيير المدرب:" : "Coach Transfer Notice:"}
                </p>
                <p className="mt-1 text-[#9FA8B6]">
                  {isRtl
                    ? `عند قبول المدرب الجديد لطلبك، سيتم نقل اشتراكك تلقائياً من مدربك الحالي (${activeCoach.coachName})، وسيبدأ المدرب الجديد في إعداد برامجك التدريبية والغذائية.`
                    : `Upon acceptance, your training will officially transfer from Coach ${activeCoach.coachName} to Coach ${selectedCoach.fullName}.`}
                </p>
              </div>
            )}

            <form onSubmit={handleSendRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#9FA8B6] mb-1.5">
                  {isRtl
                    ? "رسالة تمهيدية أو أهدافك الرياضية (اختياري، بحد أقصى 1000 حرف):"
                    : "Introductory Note or Fitness Goals (Optional, max 1000 chars):"}
                </label>
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={requestNotes}
                  onChange={(e) => setRequestNotes(e.target.value)}
                  placeholder={
                    isRtl
                      ? "مثال: أرغب في التركيز على بناء الكتلة العضلية وتحسين القوة العامة..."
                      : "e.g. Looking to improve muscle hypertrophy and strength with structured coaching..."
                  }
                  className="w-full p-3 rounded-xl bg-[#090B10] border border-[#343B46] text-sm text-[#E5E9EF] focus:outline-none focus:border-[#D6A85F] resize-none"
                />
                <div className="text-end text-[10px] text-[#6F7A8A] mt-1">{requestNotes.length} / 1000</div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedCoach(null)}
                  disabled={isSubmitting}
                  className="border-[#343B46] text-[#9FA8B6] hover:bg-[#222833] cursor-pointer"
                >
                  {isRtl ? "إلغاء" : "Cancel"}
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#D6A85F] hover:bg-[#c4974f] text-[#090B10] font-bold cursor-pointer"
                >
                  {isSubmitting ? (
                    <Spinner size="sm" className="me-2 text-[#090B10]" />
                  ) : (
                    <Send className="w-4 h-4 me-2" />
                  )}
                  {isRtl ? "إرسال الطلب الآن" : "Submit Request"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
