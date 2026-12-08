"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileWarning,
  PlusCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  ChevronRight,
  ChevronLeft,
  X,
  History,
  ShieldAlert,
  Send,
  MessageSquare,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import {
  getTraineeComplaints,
  submitComplaint,
  getComplaintById,
  ComplaintItem,
} from "@/lib/api/complaints";
import { getAvailableCoaches, CoachDirectoryItem } from "@/lib/api/relationships";

export default function TraineeComplaintsPage() {
  const { direction } = useLanguage();
  const { user } = useAuth();
  const isRtl = direction === "rtl";
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  const [isLoading, setIsLoading] = useState(true);
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [coaches, setCoaches] = useState<CoachDirectoryItem[]>([]);

  // Submission Modal
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [selectedCoachId, setSelectedCoachId] = useState<number | "">("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Details Modal
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintItem | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function loadData() {
    if (!user?.id) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const traineeId = Number(user.id);
      const [list, coachList] = await Promise.all([
        getTraineeComplaints(traineeId),
        getAvailableCoaches(),
      ]);
      setComplaints(list);
      setCoaches(coachList);
      if (coachList.length > 0 && selectedCoachId === "") {
        setSelectedCoachId(coachList[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل تحميل الشكاوى." : "Failed to load complaints."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [user]);

  async function handleSubmitComplaint(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCoachId) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await submitComplaint(Number(selectedCoachId), subject, description);
      setSuccessMsg(
        isRtl
          ? "تم تقديم الشكوى بنجاح وسيتم مراجعتها من قبل الإدارة بسرية تامة."
          : "Complaint submitted successfully. An administrator will review it under strict confidentiality."
      );
      setIsSubmitOpen(false);
      setSubject("");
      setDescription("");
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل تقديم الشكوى." : "Failed to submit complaint."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleViewDetails(id: number) {
    setLoadingDetails(true);
    try {
      const details = await getComplaintById(id);
      setSelectedComplaint(details);
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل تحميل تفاصيل الشكوى." : "Failed to load complaint details."));
    } finally {
      setLoadingDetails(false);
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case "Submitted":
        return <Badge variant="neutral" className="border-amber-500/40 text-amber-300">{isRtl ? "مقدمة" : "Submitted"}</Badge>;
      case "UnderReview":
        return <Badge variant="warning" className="bg-blue-950/70 text-blue-300 border-blue-500/40">{isRtl ? "قيد المراجعة" : "Under Review"}</Badge>;
      case "Resolved":
        return <Badge variant="success">{isRtl ? "تم الحل" : "Resolved"}</Badge>;
      case "Rejected":
        return <Badge variant="danger">{isRtl ? "مرفوضة" : "Rejected"}</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  }

  function formatSafeDate(dateVal?: string | Date | null): string {
    if (!dateVal) return "—";
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString(isRtl ? "ar-EG" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#343B46] pb-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E5E9EF] flex items-center gap-3">
                <FileWarning className="w-8 h-8 text-[#D6A85F]" />
                {isRtl ? "مركز الشكاوى والنزاعات" : "Grievances & Complaints Center"}
              </h1>
              <p className="text-sm text-[#9FA8B6] mt-1">
                {isRtl
                  ? "قناة تواصل سرية ومباشرة مع الإدارة لحل أي نزاعات أو مشكلات مع المدربين."
                  : "Confidential channel to report grievances and communicate directly with management."}
              </p>
            </div>

            <Button
              onClick={() => setIsSubmitOpen(true)}
              className="bg-[#D6A85F] hover:bg-[#c4974f] text-[#090B10] font-bold shrink-0"
            >
              <PlusCircle className="w-4 h-4 me-2" />
              {isRtl ? "تقديم شكوى جديدة" : "File a Complaint"}
            </Button>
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

          {/* Privacy Notice Banner */}
          <div className="p-4 rounded-xl bg-[#141820] border border-[#343B46] flex items-start gap-3.5">
            <ShieldAlert className="w-5 h-5 text-[#D6A85F] shrink-0 mt-0.5" />
            <div className="text-xs text-[#9FA8B6] space-y-1">
              <p className="font-semibold text-[#E5E9EF]">
                {isRtl ? "ضمان الخصوصية والحيادية:" : "Confidentiality & Impartiality Guarantee:"}
              </p>
              <p>
                {isRtl
                  ? "شكواك موجهة حصرياً إلى مسؤولي إدارة Muscles Hub ولا يمكن للمدربين الاطلاع عليها نهائياً في أي وقت. يتم تسجيل كافة خطوات المراجعة في سجل تدقيق غير قابل للتعديل."
                  : "All complaints are reviewed exclusively by platform Administrators. Coaches have strictly zero access to view grievance files or resolution records."}
              </p>
            </div>
          </div>

          {/* Complaints List */}
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 text-[#9FA8B6]">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p>{isRtl ? "جاري تحميل الشكاوى..." : "Loading complaints..."}</p>
            </div>
          ) : complaints.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-[#141820] border border-[#343B46] text-[#9FA8B6] space-y-3">
              <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-400/60" />
              <h3 className="text-lg font-bold text-[#E5E9EF]">
                {isRtl ? "لا توجد شكاوى مسجلة" : "No Filed Complaints"}
              </h3>
              <p className="text-sm max-w-md mx-auto">
                {isRtl
                  ? "لم تقدم أي شكاوى حتى الآن. إذا واجهت أي مشكلة مهنية أو تدريبية، يمكنك تقديمها في أي وقت."
                  : "You have not filed any grievances. If you encounter any unprofessional conduct or coaching disputes, submit them here."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {complaints.map((c) => (
                <div
                  key={c.id}
                  onClick={() => handleViewDetails(c.id)}
                  className="p-5 rounded-2xl bg-[#141820] border border-[#343B46] hover:border-[#D6A85F]/50 transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-bold text-base text-[#E5E9EF]">{c.subject}</span>
                      {getStatusBadge(c.status)}
                      <span className="text-xs text-[#6F7A8A]">
                        {isRtl ? "ضد المدرب:" : "Against:"} <span className="text-[#D6A85F]">{c.coachName}</span>
                      </span>
                    </div>
                    <p className="text-xs text-[#9FA8B6] line-clamp-2">{c.description}</p>
                    <p className="text-[11px] text-[#6F7A8A]">
                      {isRtl ? "تاريخ التقديم:" : "Submitted on:"} {formatSafeDate(c.createdAtUtc)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <Button variant="outline" size="sm" className="border-[#343B46] text-[#9FA8B6] hover:text-[#E5E9EF]">
                      {isRtl ? "التفاصيل وسجل التدقيق" : "View Details & Audit"}
                      <Chevron className="w-4 h-4 ms-1" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* New Complaint Modal */}
          {isSubmitOpen && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#141820] border border-[#343B46] rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-950/40 border border-red-500/30 flex items-center justify-center text-red-400">
                      <FileWarning className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#E5E9EF]">
                        {isRtl ? "تقديم شكوى للإدارة" : "File a Complaint to Management"}
                      </h3>
                      <p className="text-xs text-[#9FA8B6]">
                        {isRtl ? "مراجعة سرية مستقلة من الإدارة" : "Confidential Administrative Review"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsSubmitOpen(false)}
                    className="text-[#9FA8B6] hover:text-[#E5E9EF] p-1 rounded-lg hover:bg-[#222833]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmitComplaint} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#9FA8B6] mb-1.5">
                      {isRtl ? "المدرب المعني بالشكوى:" : "Subject Coach:"}
                    </label>
                    <select
                      value={selectedCoachId}
                      onChange={(e) => setSelectedCoachId(Number(e.target.value))}
                      required
                      className="w-full p-2.5 rounded-xl bg-[#090B10] border border-[#343B46] text-sm text-[#E5E9EF] focus:outline-none focus:border-[#D6A85F]"
                    >
                      {coaches.map((coach) => (
                        <option key={coach.id} value={coach.id}>
                          {coach.fullName} ({coach.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#9FA8B6] mb-1.5">
                      {isRtl ? "موضوع الشكوى (بحد أقصى 200 حرف):" : "Subject (max 200 chars):"}
                    </label>
                    <Input
                      type="text"
                      maxLength={200}
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={
                        isRtl
                          ? "مثال: عدم الالتزام بجدول المتابعة والردود"
                          : "e.g. Failure to provide scheduled workout reviews"
                      }
                      className="bg-[#090B10] border-[#343B46] text-[#E5E9EF]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#9FA8B6] mb-1.5">
                      {isRtl ? "تفاصيل الشكوى (بحد أقصى 3000 حرف):" : "Detailed Description (max 3000 chars):"}
                    </label>
                    <textarea
                      rows={5}
                      maxLength={3000}
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={
                        isRtl
                          ? "اشرح المشكلة بالتفصيل والتواريخ ذات الصلة..."
                          : "Provide full context, dates, and details of the dispute..."
                      }
                      className="w-full p-3 rounded-xl bg-[#090B10] border border-[#343B46] text-sm text-[#E5E9EF] focus:outline-none focus:border-[#D6A85F] resize-none"
                    />
                    <div className="text-end text-[10px] text-[#6F7A8A] mt-1">{description.length} / 3000</div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsSubmitOpen(false)}
                      disabled={isSubmitting}
                      className="border-[#343B46] text-[#9FA8B6] hover:bg-[#222833]"
                    >
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-red-600 hover:bg-red-500 text-white font-bold"
                    >
                      {isSubmitting ? <Spinner size="sm" className="me-2" /> : <Send className="w-4 h-4 me-2" />}
                      {isRtl ? "إرسال الشكوى" : "Submit Complaint"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Details & Audit Modal */}
          {selectedComplaint && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#141820] border border-[#343B46] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-bold text-[#E5E9EF]">{selectedComplaint.subject}</h3>
                      {getStatusBadge(selectedComplaint.status)}
                    </div>
                    <p className="text-xs text-[#9FA8B6] mt-1">
                      {isRtl ? "ضد المدرب:" : "Subject Coach:"} <span className="text-[#D6A85F] font-semibold">{selectedComplaint.coachName}</span>
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedComplaint(null)}
                    className="text-[#9FA8B6] hover:text-[#E5E9EF] p-1 rounded-lg hover:bg-[#222833]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Complaint Body */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-[#9FA8B6] uppercase tracking-wider">
                    {isRtl ? "نص الشكوى المقدمة" : "Grievance Description"}
                  </h4>
                  <div className="p-4 rounded-xl bg-[#090B10] border border-[#343B46] text-sm text-[#E5E9EF] whitespace-pre-wrap leading-relaxed">
                    {selectedComplaint.description}
                  </div>
                </div>

                {/* Admin Resolution Section if Resolved/Rejected */}
                {selectedComplaint.adminResolution && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-[#D6A85F] uppercase tracking-wider flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {isRtl ? "قرار وتوضيح الإدارة" : "Administrative Resolution"}
                    </h4>
                    <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-sm text-emerald-200 leading-relaxed">
                      {selectedComplaint.adminResolution}
                      {selectedComplaint.resolvedAtUtc && (
                        <p className="text-[11px] text-[#9FA8B6] mt-2 border-t border-emerald-500/20 pt-2">
                          {isRtl ? "تم الاعتماد بتاريخ:" : "Resolved on:"}{" "}
                          {formatSafeDate(selectedComplaint.resolvedAtUtc)}{" "}
                          {selectedComplaint.resolvedByAdminName && `— ${selectedComplaint.resolvedByAdminName}`}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Immutable Audit Timeline */}
                <div className="space-y-3 pt-2 border-t border-[#343B46]">
                  <h4 className="text-xs font-bold text-[#9FA8B6] uppercase tracking-wider flex items-center gap-2">
                    <History className="w-4 h-4 text-[#D6A85F]" />
                    {isRtl ? "سجل التدقيق غير القابل للتعديل (Audit History)" : "Immutable Audit Trail"}
                  </h4>

                  <div className="space-y-3">
                    {selectedComplaint.auditEntries.map((audit) => (
                      <div
                        key={audit.id}
                        className="p-3.5 rounded-xl bg-[#090B10] border border-[#343B46] flex flex-col gap-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#E5E9EF]">{audit.actorName || audit.actorRole}</span>
                            <Badge variant="neutral" className="border-[#343B46] text-[10px] text-[#9FA8B6]">
                              {audit.actorRole}
                            </Badge>
                            <span className="text-[#6F7A8A]">
                              {audit.actionType}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#6F7A8A]">
                            {formatSafeDate(audit.timestampUtc)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-[#9FA8B6] mt-1">
                          <span>{isRtl ? "الحالة:" : "Status:"}</span>
                          <span className="font-semibold text-[#6F7A8A]">{audit.previousStatus || "(None)"}</span>
                          <span>&rarr;</span>
                          <span className="font-semibold text-[#D6A85F]">{audit.newStatus}</span>
                        </div>

                        {audit.resolutionNotes && (
                          <div className="mt-1 p-2 rounded-lg bg-[#141820] text-[#E5E9EF] italic">
                            &ldquo;{audit.resolutionNotes}&rdquo;
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-3 border-t border-[#343B46]">
                  <Button
                    onClick={() => setSelectedComplaint(null)}
                    variant="outline"
                    className="border-[#343B46] text-[#E5E9EF] cursor-pointer"
                  >
                    {isRtl ? "إغلاق" : "Close"}
                  </Button>
                </div>
              </div>
            </div>
          )}
    </div>
  );
}
