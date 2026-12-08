"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Inbox,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  UserCheck,
  Search,
  X,
  Users,
  ShieldCheck,
  Send,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  getCoachRequests,
  acceptAssignmentRequest,
  rejectAssignmentRequest,
  getCoachTrainees,
  AssignmentRequestItem,
  CoachTraineeRelationshipItem,
} from "@/lib/api/relationships";

export default function CoachRequestsPage() {
  const { direction } = useLanguage();
  const { user } = useAuth();
  const isRtl = direction === "rtl";

  const [isLoading, setIsLoading] = useState(true);
  const [requests, setRequests] = useState<AssignmentRequestItem[]>([]);
  const [activeAthletes, setActiveAthletes] = useState<CoachTraineeRelationshipItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("Pending");

  // Rejection Modal
  const [rejectModalReq, setRejectModalReq] = useState<AssignmentRequestItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const activeCount = activeAthletes.length;
  const isFull = activeCount >= 30;

  async function loadData() {
    if (!user?.id) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const coachId = Number(user.id);
      const [reqList, traineesList] = await Promise.all([
        getCoachRequests(coachId, statusFilter === "All" ? undefined : statusFilter),
        getCoachTrainees(coachId),
      ]);
      setRequests(reqList);
      setActiveAthletes(traineesList);
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل تحميل طلبات التدريب." : "Failed to load coaching requests."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [user, statusFilter]);

  async function handleAccept(req: AssignmentRequestItem) {
    if (!user?.id) return;
    if (isFull) {
      setErrorMsg(
        isRtl
          ? "لا يمكن قبول طلبات إضافية. لقد وصلت إلى الحد الأقصى لسعة المتدربين (30 رياضياً)."
          : "Cannot accept additional requests. You have reached the maximum athlete capacity (30 athletes)."
      );
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const coachId = Number(user.id);
      await acceptAssignmentRequest(coachId, req.id);
      setSuccessMsg(
        isRtl
          ? `تم قبول طلب المتدرب ${req.traineeName} بنجاح. أصبح الآن ضمن متدربيك النشطين.`
          : `Successfully accepted ${req.traineeName}. They are now added to your active athletes.`
      );
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل قبول الطلب." : "Failed to accept request."));
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleConfirmReject(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.id || !rejectModalReq || !rejectionReason.trim()) return;

    setIsProcessing(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const coachId = Number(user.id);
      await rejectAssignmentRequest(coachId, rejectModalReq.id, rejectionReason.trim());
      setSuccessMsg(
        isRtl
          ? `تم رفض طلب المتدرب ${rejectModalReq.traineeName}.`
          : `Request for ${rejectModalReq.traineeName} rejected.`
      );
      setRejectModalReq(null);
      setRejectionReason("");
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل رفض الطلب." : "Failed to reject request."));
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090B10] text-[#E5E9EF] flex flex-col font-sans">
      <Navbar />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar className="hidden md:block w-64 shrink-0 border-r border-[#343B46]" />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#343B46] pb-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E5E9EF] flex items-center gap-3">
                <Inbox className="w-8 h-8 text-[#D6A85F]" />
                {isRtl ? "طلبات التدريب الواردة" : "Incoming Athlete Requests"}
              </h1>
              <p className="text-sm text-[#9FA8B6] mt-1">
                {isRtl
                  ? "إدارة وقبول طلبات الانضمام ونقل التدريب المقدمة من الرياضيين."
                  : "Manage, accept, or reject assignment and transfer requests from athletes."}
              </p>
            </div>

            {/* Capacity Counter Widget */}
            <div className="flex items-center gap-4 bg-[#141820] border border-[#343B46] rounded-2xl p-3 px-5 shadow-lg">
              <Users className="w-6 h-6 text-[#D6A85F]" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#9FA8B6] font-medium">
                    {isRtl ? "سعة المتدربين النشطين:" : "Active Athletes Capacity:"}
                  </span>
                  <span
                    className={`text-sm font-black px-2 py-0.5 rounded-full ${
                      isFull
                        ? "bg-red-950/80 text-red-300 border border-red-500/40"
                        : "bg-emerald-950/80 text-emerald-300 border border-emerald-500/40"
                    }`}
                  >
                    {activeCount} / 30
                  </span>
                </div>
                {isFull && (
                  <p className="text-[11px] text-red-400 mt-0.5 font-semibold">
                    {isRtl ? "السعة مكتملة. لا يمكنك قبول رياضيين جدد." : "Capacity full. Cannot accept new athletes."}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Alerts */}
          {errorMsg && (
            <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/50 text-red-200 text-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button onClick={() => setErrorMsg(null)} className="text-red-400 hover:text-red-200">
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
              <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-emerald-200">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 border-b border-[#343B46] pb-3 overflow-x-auto">
            {["Pending", "Accepted", "Rejected", "Cancelled", "All"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  statusFilter === status
                    ? "bg-[#D6A85F] text-[#090B10] shadow-md shadow-[#D6A85F]/20"
                    : "bg-[#141820] text-[#9FA8B6] hover:text-[#E5E9EF] border border-[#343B46]"
                }`}
              >
                {status === "Pending"
                  ? isRtl
                    ? "قيد الانتظار"
                    : "Pending"
                  : status === "Accepted"
                  ? isRtl
                    ? "المقبولة"
                    : "Accepted"
                  : status === "Rejected"
                  ? isRtl
                    ? "المرفوضة"
                    : "Rejected"
                  : status === "Cancelled"
                  ? isRtl
                    ? "الملغاة"
                    : "Cancelled"
                  : isRtl
                  ? "الكل"
                  : "All"}
              </button>
            ))}
          </div>

          {/* Requests List */}
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 text-[#9FA8B6]">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p>{isRtl ? "جاري تحميل الطلبات..." : "Loading requests..."}</p>
            </div>
          ) : requests.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-[#141820] border border-[#343B46] text-[#9FA8B6] space-y-3">
              <Inbox className="w-12 h-12 mx-auto text-[#6F7A8A]" />
              <h3 className="text-lg font-bold text-[#E5E9EF]">
                {isRtl ? "لا توجد طلبات في هذا القسم" : "No Requests Found"}
              </h3>
              <p className="text-sm max-w-md mx-auto">
                {isRtl
                  ? "عندما يقدم رياضي طلباً للانضمام إلى تدريبك، سيظهر مباشرة هنا."
                  : "When athletes submit coaching requests to you, they will appear here."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {requests.map((req) => {
                const isPending = req.status === "Pending" || (req.status as any) === 0;
                const isAccepted = req.status === "Accepted" || (req.status as any) === 1;
                const isRejected = req.status === "Rejected" || (req.status as any) === 2;
                const isCancelled = req.status === "Cancelled" || (req.status as any) === 3;
                const isTransfer = req.requestType === "CoachChange" || (req.requestType as any) === 1;
                const statusLabel = isPending
                  ? isRtl ? "قيد الانتظار" : "Pending"
                  : isAccepted
                  ? isRtl ? "مقبول" : "Accepted"
                  : isRejected
                  ? isRtl ? "مرفوض" : "Rejected"
                  : isCancelled
                  ? isRtl ? "ملغى" : "Cancelled"
                  : String(req.status);

                return (
                  <Card
                    key={req.id}
                    className="bg-[#141820] border-[#343B46] hover:border-[#D6A85F]/40 transition-all p-5"
                  >
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-bold text-lg text-[#E5E9EF]">{req.traineeName}</span>
                          <span className="text-xs text-[#9FA8B6]">({req.traineeEmail})</span>

                          <Badge
                            variant={
                              isPending
                                ? "warning"
                                : isAccepted
                                ? "success"
                                : isRejected
                                ? "danger"
                                : "neutral"
                            }
                          >
                            {statusLabel}
                          </Badge>

                          <Badge
                            variant="neutral"
                            className={
                              isTransfer
                                ? "border-amber-500/40 text-amber-300"
                                : "border-blue-500/40 text-blue-300"
                            }
                          >
                            {isTransfer
                              ? isRtl
                                ? "نقل من مدرب آخر"
                                : "Coach Transfer"
                              : isRtl
                              ? "اشتراك أولي"
                              : "Initial Assignment"}
                          </Badge>
                        </div>

                        {isTransfer && req.currentCoachName && (
                          <p className="text-xs text-[#9FA8B6]">
                            {isRtl ? "المدرب السابق المشرف:" : "Transferring from Coach:"}{" "}
                            <span className="text-[#D6A85F] font-semibold">{req.currentCoachName}</span>
                          </p>
                        )}

                        {req.notes && (
                          <div className="p-3 rounded-xl bg-[#090B10] border border-[#343B46]/60 text-xs text-[#E5E9EF] italic">
                            &ldquo;{req.notes}&rdquo;
                          </div>
                        )}

                        {req.rejectionReason && (
                          <p className="text-xs text-red-400">
                            {isRtl ? "سبب الرفض:" : "Rejection Reason:"} {req.rejectionReason}
                          </p>
                        )}

                        <p className="text-[11px] text-[#6F7A8A]">
                          {isRtl ? "تاريخ الطلب:" : "Submitted on:"}{" "}
                          {new Date(req.createdAtUtc).toLocaleString()}
                        </p>
                      </div>

                      {/* Action Buttons */}
                      {isPending && (
                        <div className="flex items-center gap-3 shrink-0 self-stretch sm:self-auto">
                          <Button
                            onClick={() => handleAccept(req)}
                            disabled={isProcessing || isFull}
                            isLoading={isProcessing}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
                          >
                            <CheckCircle2 className="w-4 h-4 me-1.5" />
                            {isRtl ? "قبول التدريب" : "Accept Athlete"}
                          </Button>

                          <Button
                            variant="outline"
                            onClick={() => {
                              setRejectModalReq(req);
                              setRejectionReason("");
                            }}
                            disabled={isProcessing}
                            className="border-red-500/40 text-red-400 hover:bg-red-950/40 text-xs"
                          >
                            <XCircle className="w-4 h-4 me-1.5" />
                            {isRtl ? "رفض" : "Reject"}
                          </Button>
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Rejection Modal */}
          {rejectModalReq && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#141820] border border-[#343B46] rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <div className="flex items-center gap-3 text-red-400">
                    <XCircle className="w-6 h-6" />
                    <h3 className="text-lg font-bold text-[#E5E9EF]">
                      {isRtl ? "رفض طلب التدريب" : "Reject Assignment Request"}
                    </h3>
                  </div>
                  <button
                    onClick={() => setRejectModalReq(null)}
                    className="text-[#9FA8B6] hover:text-[#E5E9EF] p-1 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-xs text-[#9FA8B6]">
                  {isRtl
                    ? `يرجى تحديد سبب رفض طلب المتدرب ${rejectModalReq.traineeName}:`
                    : `Please specify the reason for declining ${rejectModalReq.traineeName}'s request:`}
                </p>

                <form onSubmit={handleConfirmReject} className="space-y-4">
                  <div>
                    <textarea
                      rows={3}
                      maxLength={500}
                      required
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder={
                        isRtl
                          ? "مثال: عدم توفر جدول تدريبي متوافق حالياً، أو تخصص مختلف..."
                          : "e.g. Schedule incompatibility, different specialty focus..."
                      }
                      className="w-full p-3 rounded-xl bg-[#090B10] border border-[#343B46] text-sm text-[#E5E9EF] focus:outline-none focus:border-red-500 resize-none"
                    />
                    <div className="text-end text-[10px] text-[#6F7A8A] mt-1">
                      {rejectionReason.length} / 500
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setRejectModalReq(null)}
                      disabled={isProcessing}
                      className="border-[#343B46] text-[#9FA8B6]"
                    >
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button
                      type="submit"
                      disabled={isProcessing || !rejectionReason.trim()}
                      className="bg-red-600 hover:bg-red-500 text-white font-bold"
                    >
                      {isProcessing ? <Spinner size="sm" className="me-2" /> : null}
                      {isRtl ? "تأكيد الرفض" : "Confirm Rejection"}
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
