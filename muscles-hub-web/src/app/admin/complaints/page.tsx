"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileWarning,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  History,
  X,
  Send,
  Eye,
  RefreshCw,
  Clock,
  ShieldCheck,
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
  getAllComplaints,
  getComplaintById,
  updateComplaintStatus,
  ComplaintItem,
} from "@/lib/api/complaints";

export default function AdminComplaintsPage() {
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";

  const [isLoading, setIsLoading] = useState(true);
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Review Drawer / Modal
  const [activeComplaint, setActiveComplaint] = useState<ComplaintItem | null>(null);
  const [targetStatus, setTargetStatus] = useState<string>("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function loadData() {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const list = await getAllComplaints(statusFilter === "All" ? undefined : statusFilter);
      setComplaints(list);
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل تحميل الشكاوى." : "Failed to load complaints."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  async function openReviewModal(complaintId: number) {
    try {
      const full = await getComplaintById(complaintId);
      setActiveComplaint(full);
      setTargetStatus("");
      setResolutionNotes("");
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل تحميل تفاصيل الشكوى." : "Failed to load details."));
    }
  }

  async function handleStatusUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeComplaint || !targetStatus) return;

    setIsUpdating(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const updated = await updateComplaintStatus(
        activeComplaint.id,
        targetStatus,
        resolutionNotes.trim() ? resolutionNotes.trim() : undefined
      );

      setSuccessMsg(
        isRtl
          ? `تم تحديث حالة الشكوى بنجاح إلى '${targetStatus}'. تم تسجيل العملية في سجل التدقيق.`
          : `Complaint status updated to '${targetStatus}'. Action recorded in immutable audit log.`
      );
      setActiveComplaint(updated);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل تحديث حالة الشكوى." : "Failed to update status."));
    } finally {
      setIsUpdating(false);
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

  const filteredComplaints = complaints.filter(
    (c) =>
      c.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.traineeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.coachName.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
                <FileWarning className="w-8 h-8 text-[#D6A85F]" />
                {isRtl ? "إدارة الشكاوى والنزاعات الرياضية" : "Trainee Complaints & Grievance Governance"}
              </h1>
              <p className="text-sm text-[#9FA8B6] mt-1">
                {isRtl
                  ? "مراجعة شكاوى المتدربين والتحقيق فيها، واتخاذ القرارات مع توثيق سجل التدقيق غير القابل للتعديل."
                  : "Investigate athlete complaints, record administrative resolutions, and manage immutable audit history."}
              </p>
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

          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="w-5 h-5 text-[#9FA8B6] absolute top-3.5 start-3.5 pointer-events-none" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isRtl ? "ابحث بالموضوع، أو اسم الرياضي أو المدرب..." : "Search by subject, athlete, or coach..."}
                className="ps-10 bg-[#141820] border-[#343B46] text-[#E5E9EF]"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              {["All", "Submitted", "UnderReview", "Resolved", "Rejected"].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    statusFilter === st
                      ? "bg-[#D6A85F] text-[#090B10]"
                      : "bg-[#141820] text-[#9FA8B6] border border-[#343B46]"
                  }`}
                >
                  {st === "All"
                    ? isRtl
                      ? "الكل"
                      : "All"
                    : st === "Submitted"
                    ? isRtl
                      ? "المقدمة"
                      : "Submitted"
                    : st === "UnderReview"
                    ? isRtl
                      ? "قيد المراجعة"
                      : "Under Review"
                    : st === "Resolved"
                    ? isRtl
                      ? "تم الحل"
                      : "Resolved"
                    : isRtl
                    ? "المرفوضة"
                    : "Rejected"}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 text-[#9FA8B6]">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p>{isRtl ? "جاري تحميل الشكاوى..." : "Loading complaints..."}</p>
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-[#141820] border border-[#343B46] text-[#9FA8B6]">
              <p className="text-lg font-medium">{isRtl ? "لا توجد شكاوى مطابقة." : "No complaints found."}</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#343B46] bg-[#141820] overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="bg-[#1A1F29] border-b border-[#343B46] text-[#9FA8B6] uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-4 text-start">#</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "الموضوع" : "Subject"}</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "الشاكي (المتدرب)" : "Complainant"}</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "المدرب المعني" : "Subject Coach"}</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "الحالة" : "Status"}</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "تاريخ التقديم" : "Submitted"}</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "إجراء" : "Action"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#343B46]/60">
                    {filteredComplaints.map((c) => (
                      <tr key={c.id} className="hover:bg-[#1A1F29]/50 transition-colors">
                        <td className="py-3 px-4 text-[#6F7A8A] font-mono">#{c.id}</td>
                        <td className="py-3 px-4 font-bold text-[#E5E9EF] max-w-xs truncate">
                          {c.subject}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#E5E9EF]">{c.traineeName}</div>
                          <div className="text-[11px] text-[#9FA8B6]">{c.traineeEmail}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#D6A85F]">{c.coachName}</div>
                          <div className="text-[11px] text-[#9FA8B6]">{c.coachEmail}</div>
                        </td>
                        <td className="py-3 px-4">{getStatusBadge(c.status)}</td>
                        <td className="py-3 px-4 text-[#9FA8B6]">
                          {new Date(c.createdAtUtc).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openReviewModal(c.id)}
                            className="border-[#343B46] text-[#D6A85F] hover:bg-[#D6A85F]/10 text-xs"
                          >
                            <Eye className="w-3.5 h-3.5 me-1" />
                            {isRtl ? "مراجعة واتخاذ قرار" : "Review & Decide"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Review / Decision Modal */}
          {activeComplaint && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#141820] border border-[#343B46] rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-bold text-[#E5E9EF]">
                        {isRtl ? "مراجعة الشكوى رقم #" : "Reviewing Complaint #"}{activeComplaint.id}
                      </h3>
                      {getStatusBadge(activeComplaint.status)}
                    </div>
                    <p className="text-xs text-[#9FA8B6] mt-1">
                      {isRtl ? "الموضوع:" : "Subject:"} <span className="font-semibold text-[#E5E9EF]">{activeComplaint.subject}</span>
                    </p>
                  </div>
                  <button onClick={() => setActiveComplaint(null)} className="text-[#9FA8B6] hover:text-[#E5E9EF] p-1">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Parties Involved */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-[#090B10] border border-[#343B46] space-y-1">
                    <span className="text-[10px] font-bold text-[#9FA8B6] uppercase tracking-wider">
                      {isRtl ? "الشاكي (المتدرب)" : "Complainant (Trainee)"}
                    </span>
                    <p className="font-bold text-[#E5E9EF] text-sm">{activeComplaint.traineeName}</p>
                    <p className="text-xs text-[#9FA8B6]">{activeComplaint.traineeEmail}</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#090B10] border border-[#343B46] space-y-1">
                    <span className="text-[10px] font-bold text-[#9FA8B6] uppercase tracking-wider">
                      {isRtl ? "المدرب المشكو في حقه" : "Subject Coach"}
                    </span>
                    <p className="font-bold text-[#D6A85F] text-sm">{activeComplaint.coachName}</p>
                    <p className="text-xs text-[#9FA8B6]">{activeComplaint.coachEmail}</p>
                  </div>
                </div>

                {/* Grievance Body */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-[#9FA8B6] uppercase tracking-wider">
                    {isRtl ? "نص الشكوى المقدمة" : "Grievance Description"}
                  </h4>
                  <div className="p-4 rounded-xl bg-[#090B10] border border-[#343B46] text-sm text-[#E5E9EF] whitespace-pre-wrap leading-relaxed">
                    {activeComplaint.description}
                  </div>
                </div>

                {/* Current Resolution (if already resolved or rejected) */}
                {activeComplaint.adminResolution && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-[#D6A85F] uppercase tracking-wider">
                      {isRtl ? "القرار الإداري المعتمد" : "Current Resolution Record"}
                    </h4>
                    <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-sm text-emerald-200 leading-relaxed">
                      {activeComplaint.adminResolution}
                      {activeComplaint.resolvedAtUtc && (
                        <p className="text-[11px] text-[#9FA8B6] mt-2 border-t border-emerald-500/20 pt-2">
                          {isRtl ? "تم الاعتماد بتاريخ:" : "Adopted on:"}{" "}
                          {new Date(activeComplaint.resolvedAtUtc).toLocaleString()}{" "}
                          {activeComplaint.resolvedByAdminName && `— ${activeComplaint.resolvedByAdminName}`}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Action Section based on Transition Matrix */}
                <form onSubmit={handleStatusUpdate} className="space-y-4 p-4 rounded-xl bg-[#1A1F29] border border-[#343B46]">
                  <h4 className="text-xs font-bold text-[#E5E9EF] uppercase tracking-wider flex items-center gap-2">
                    <Send className="w-4 h-4 text-[#D6A85F]" />
                    {isRtl ? "اتخاذ قرار إداري وتحديث الحالة" : "Administrative Decision & State Transition"}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeComplaint.status === "Submitted" && (
                      <>
                        <button
                          type="button"
                          onClick={() => setTargetStatus("UnderReview")}
                          className={`p-3 rounded-xl border text-xs font-bold text-center transition-all ${
                            targetStatus === "UnderReview"
                              ? "bg-blue-600 text-white border-blue-400"
                              : "bg-[#090B10] text-blue-300 border-blue-500/40 hover:bg-blue-950/30"
                          }`}
                        >
                          {isRtl ? "بدء المراجعة والتحقيق" : "Start Review (UnderReview)"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTargetStatus("Resolved")}
                          className={`p-3 rounded-xl border text-xs font-bold text-center transition-all ${
                            targetStatus === "Resolved"
                              ? "bg-emerald-600 text-white border-emerald-400"
                              : "bg-[#090B10] text-emerald-300 border-emerald-500/40 hover:bg-emerald-950/30"
                          }`}
                        >
                          {isRtl ? "قبول الشكوى وحلها" : "Resolve Complaint"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTargetStatus("Rejected")}
                          className={`p-3 rounded-xl border text-xs font-bold text-center transition-all ${
                            targetStatus === "Rejected"
                              ? "bg-red-600 text-white border-red-400"
                              : "bg-[#090B10] text-red-300 border-red-500/40 hover:bg-red-950/30"
                          }`}
                        >
                          {isRtl ? "رفض الشكوى" : "Reject Complaint"}
                        </button>
                      </>
                    )}

                    {activeComplaint.status === "UnderReview" && (
                      <>
                        <button
                          type="button"
                          onClick={() => setTargetStatus("Resolved")}
                          className={`p-3 rounded-xl border text-xs font-bold text-center transition-all ${
                            targetStatus === "Resolved"
                              ? "bg-emerald-600 text-white border-emerald-400"
                              : "bg-[#090B10] text-emerald-300 border-emerald-500/40 hover:bg-emerald-950/30"
                          }`}
                        >
                          {isRtl ? "قبول الشكوى وحلها" : "Resolve Complaint"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTargetStatus("Rejected")}
                          className={`p-3 rounded-xl border text-xs font-bold text-center transition-all ${
                            targetStatus === "Rejected"
                              ? "bg-red-600 text-white border-red-400"
                              : "bg-[#090B10] text-red-300 border-red-500/40 hover:bg-red-950/30"
                          }`}
                        >
                          {isRtl ? "رفض الشكوى" : "Reject Complaint"}
                        </button>
                      </>
                    )}

                    {(activeComplaint.status === "Resolved" || activeComplaint.status === "Rejected") && (
                      <button
                        type="button"
                        onClick={() => setTargetStatus("UnderReview")}
                        className={`p-3 rounded-xl border text-xs font-bold text-center transition-all sm:col-span-3 ${
                          targetStatus === "UnderReview"
                            ? "bg-amber-600 text-white border-amber-400"
                            : "bg-[#090B10] text-amber-300 border-amber-500/40 hover:bg-amber-950/30"
                        }`}
                      >
                        <RefreshCw className="w-4 h-4 inline me-2" />
                        {isRtl ? "إعادة فتح الشكوى للتحقيق (Reopen to UnderReview)" : "Reopen Complaint for Investigation (UnderReview)"}
                      </button>
                    )}
                  </div>

                  {targetStatus && (
                    <div className="space-y-2 pt-2 animate-in fade-in duration-150">
                      <label className="block text-xs font-semibold text-[#9FA8B6]">
                        {targetStatus === "UnderReview" && (activeComplaint.status === "Resolved" || activeComplaint.status === "Rejected")
                          ? isRtl
                            ? "سبب وتفاصيل إعادة فتح الشكوى (إلزامي):"
                            : "Reopening Rationale & Details (Mandatory):"
                          : targetStatus === "UnderReview"
                          ? isRtl
                            ? "ملاحظات أولية (اختياري):"
                            : "Preliminary Review Notes (Optional):"
                          : isRtl
                          ? "قرار وتفاصيل الحل أو الرفض (إلزامي، بحد أقصى 2000 حرف):"
                          : "Administrative Resolution Notes (Mandatory, max 2000 chars):"}
                      </label>
                      <textarea
                        rows={3}
                        maxLength={2000}
                        required={targetStatus !== "UnderReview" || activeComplaint.status === "Resolved" || activeComplaint.status === "Rejected"}
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                        placeholder={
                          isRtl
                            ? "اكتب تفاصيل القرار الإداري والإجراءات المتخذة..."
                            : "Enter official administrative findings and actions taken..."
                        }
                        className="w-full p-3 rounded-xl bg-[#090B10] border border-[#343B46] text-xs text-[#E5E9EF] focus:outline-none focus:border-[#D6A85F] resize-none"
                      />
                      <div className="flex justify-between items-center text-[10px] text-[#6F7A8A]">
                        <span>
                          {targetStatus === "UnderReview" && (activeComplaint.status === "Resolved" || activeComplaint.status === "Rejected")
                            ? isRtl
                              ? "* إعادة الفتح ستحذف كافة حقول القرار الحالية وتعيد الشكوى قيد المراجعة مع تسجيل التدقيق."
                              : "* Reopening strictly clears all existing resolution fields and sets state to UnderReview."
                            : ""}
                        </span>
                        <span>{resolutionNotes.length} / 2000</span>
                      </div>

                      <div className="flex justify-end gap-3 pt-2">
                        <Button
                          type="submit"
                          disabled={
                            isUpdating ||
                            ((targetStatus !== "UnderReview" || activeComplaint.status === "Resolved" || activeComplaint.status === "Rejected") &&
                              !resolutionNotes.trim())
                          }
                          className="bg-[#D6A85F] hover:bg-[#c4974f] text-[#090B10] font-bold text-xs"
                        >
                          {isUpdating ? <Spinner size="sm" className="me-2 text-[#090B10]" /> : null}
                          {isRtl ? "تأكيد واعتماد القرار" : "Confirm & Save Decision"}
                        </Button>
                      </div>
                    </div>
                  )}
                </form>

                {/* Immutable Audit Trail */}
                <div className="space-y-3 pt-2 border-t border-[#343B46]">
                  <h4 className="text-xs font-bold text-[#9FA8B6] uppercase tracking-wider flex items-center gap-2">
                    <History className="w-4 h-4 text-[#D6A85F]" />
                    {isRtl ? "سجل التدقيق غير القابل للتعديل (Immutable Audit Trail)" : "Immutable Audit Trail"}
                  </h4>

                  <div className="space-y-2.5">
                    {activeComplaint.auditEntries.map((audit) => (
                      <div
                        key={audit.id}
                        className="p-3 rounded-xl bg-[#090B10] border border-[#343B46] flex flex-col gap-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#E5E9EF]">{audit.actorName || audit.actorRole}</span>
                            <Badge variant="neutral" className="border-[#343B46] text-[10px] text-[#9FA8B6]">
                              {audit.actorRole}
                            </Badge>
                            <span className="text-[#6F7A8A] font-mono text-[11px]">{audit.actionType}</span>
                          </div>
                          <span className="text-[11px] text-[#6F7A8A]">
                            {new Date(audit.timestampUtc).toLocaleString()}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-[#9FA8B6] mt-0.5">
                          <span>{isRtl ? "انتقال الحالة:" : "Transition:"}</span>
                          <span className="font-semibold text-[#6F7A8A]">{audit.previousStatus || "(None)"}</span>
                          <span>&rarr;</span>
                          <span className="font-semibold text-[#D6A85F]">{audit.newStatus}</span>
                        </div>

                        {audit.resolutionNotes && (
                          <div className="mt-1 p-2 rounded-lg bg-[#141820] text-[#E5E9EF] italic text-xs">
                            &ldquo;{audit.resolutionNotes}&rdquo;
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-3 border-t border-[#343B46]">
                  <Button
                    onClick={() => setActiveComplaint(null)}
                    variant="outline"
                    className="border-[#343B46] text-[#E5E9EF]"
                  >
                    {isRtl ? "إغلاق" : "Close"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
