"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Link2,
  Users,
  UserPlus,
  Search,
  CheckCircle2,
  AlertTriangle,
  History,
  X,
  Send,
  Calendar,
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
  getAllRelationships,
  getAvailableCoaches,
  adminAssignCoach,
  CoachTraineeRelationshipItem,
  CoachDirectoryItem,
} from "@/lib/api/relationships";
import { getAdminTrainees } from "@/lib/api/admin";

export default function AdminRelationshipsPage() {
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";

  const [isLoading, setIsLoading] = useState(true);
  const [relationships, setRelationships] = useState<CoachTraineeRelationshipItem[]>([]);
  const [coaches, setCoaches] = useState<CoachDirectoryItem[]>([]);
  const [trainees, setTrainees] = useState<{ id: number; fullName: string; email: string }[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  // Assign/Transfer Modal
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedTraineeId, setSelectedTraineeId] = useState<number | "">("");
  const [selectedCoachId, setSelectedCoachId] = useState<number | "">("");
  const [adminNotes, setAdminNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function loadData() {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [rels, coachList, traineeList] = await Promise.all([
        getAllRelationships(),
        getAvailableCoaches(),
        getAdminTrainees().catch(() => []),
      ]);
      setRelationships(rels);
      setCoaches(coachList);
      setTrainees(traineeList);
      if (coachList.length > 0 && selectedCoachId === "") {
        setSelectedCoachId(coachList[0].id);
      }
      if (traineeList.length > 0 && selectedTraineeId === "") {
        setSelectedTraineeId(traineeList[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل تحميل سجل العلاقات." : "Failed to load relationships."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAssignSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCoachId || !selectedTraineeId) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await adminAssignCoach(Number(selectedCoachId), Number(selectedTraineeId), adminNotes);
      setSuccessMsg(
        isRtl
          ? "تم تعيين/نقل المدرب للمتدرب بنجاح وفق الضوابط الإدارية."
          : "Coach successfully assigned/transferred to athlete."
      );
      setIsAssignOpen(false);
      setAdminNotes("");
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? "فشل تنفيذ التعيين." : "Failed to assign coach."));
    } finally {
      setIsSubmitting(false);
    }
  }

  const filteredRels = relationships.filter((r) => {
    const matchesSearch =
      r.traineeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.coachName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.traineeEmail.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "All" || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
                <Link2 className="w-8 h-8 text-[#D6A85F]" />
                {isRtl ? "إدارة علاقات المدربين والمتدربين" : "Coach–Trainee Relationships"}
              </h1>
              <p className="text-sm text-[#9FA8B6] mt-1">
                {isRtl
                  ? "السجل الشامل للعلاقات التدريبية الحالية والمنقولة والمنتهية، مع صلاحيات التعيين الإداري المباشر."
                  : "Authoritative directory of active, transferred, and terminated coach-trainee pairs."}
              </p>
            </div>

            <Button
              onClick={() => setIsAssignOpen(true)}
              className="bg-[#D6A85F] hover:bg-[#c4974f] text-[#090B10] font-bold shrink-0"
            >
              <UserPlus className="w-4 h-4 me-2" />
              {isRtl ? "تعيين أو نقل مدرب" : "Assign / Transfer Coach"}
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

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="w-5 h-5 text-[#9FA8B6] absolute top-3.5 start-3.5 pointer-events-none" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isRtl ? "ابحث باسم الرياضي أو المدرب..." : "Search by athlete or coach..."}
                className="ps-10 bg-[#141820] border-[#343B46] text-[#E5E9EF]"
              />
            </div>

            <div className="flex items-center gap-2">
              {["All", "Active", "Transferred", "Terminated"].map((st) => (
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
                    : st === "Active"
                    ? isRtl
                      ? "نشط"
                      : "Active"
                    : st === "Transferred"
                    ? isRtl
                      ? "منقول"
                      : "Transferred"
                    : isRtl
                    ? "منتهي"
                    : "Terminated"}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 text-[#9FA8B6]">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p>{isRtl ? "جاري تحميل سجل العلاقات..." : "Loading relationships..."}</p>
            </div>
          ) : filteredRels.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-[#141820] border border-[#343B46] text-[#9FA8B6]">
              <p className="text-lg font-medium">{isRtl ? "لا توجد علاقات تدريب مطابقة." : "No relationships found."}</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#343B46] bg-[#141820] overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="bg-[#1A1F29] border-b border-[#343B46] text-[#9FA8B6] uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-4 text-start">#</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "المتدرب" : "Trainee"}</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "المدرب المشرف" : "Coach"}</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "الحالة" : "Status"}</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "تاريخ البدء" : "Started"}</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "تاريخ الانتهاء" : "Ended"}</th>
                      <th className="py-3 px-4 text-start">{isRtl ? "ملاحظات وتفاصيل" : "Notes"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#343B46]/60">
                    {filteredRels.map((rel) => (
                      <tr key={rel.id} className="hover:bg-[#1A1F29]/50 transition-colors">
                        <td className="py-3 px-4 text-[#6F7A8A] font-mono">#{rel.id}</td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#E5E9EF]">{rel.traineeName}</div>
                          <div className="text-[11px] text-[#9FA8B6]">{rel.traineeEmail}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#D6A85F]">{rel.coachName}</div>
                          <div className="text-[11px] text-[#9FA8B6]">{rel.coachEmail}</div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              rel.status === "Active"
                                ? "success"
                                : rel.status === "Transferred"
                                ? "warning"
                                : "neutral"
                            }
                          >
                            {rel.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-[#9FA8B6]">
                          {new Date(rel.startedAtUtc).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-[#9FA8B6]">
                          {rel.endedAtUtc ? new Date(rel.endedAtUtc).toLocaleDateString() : "—"}
                        </td>
                        <td className="py-3 px-4 text-[#9FA8B6] max-w-xs truncate">
                          {rel.terminationReason || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Admin Assign / Transfer Modal */}
          {isAssignOpen && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#141820] border border-[#343B46] rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <div className="flex items-center gap-3">
                    <UserPlus className="w-6 h-6 text-[#D6A85F]" />
                    <h3 className="text-lg font-bold text-[#E5E9EF]">
                      {isRtl ? "التعيين أو النقل الإداري المباشر" : "Direct Admin Assignment / Transfer"}
                    </h3>
                  </div>
                  <button onClick={() => setIsAssignOpen(false)} className="text-[#9FA8B6] hover:text-[#E5E9EF] p-1">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleAssignSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#9FA8B6] mb-1.5">
                      {isRtl ? "اختر المتدرب:" : "Select Trainee:"}
                    </label>
                    <select
                      value={selectedTraineeId}
                      onChange={(e) => setSelectedTraineeId(Number(e.target.value))}
                      required
                      className="w-full p-2.5 rounded-xl bg-[#090B10] border border-[#343B46] text-sm text-[#E5E9EF]"
                    >
                      {trainees.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.fullName} ({t.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#9FA8B6] mb-1.5">
                      {isRtl ? "اختر المدرب المستهدف:" : "Select Target Coach:"}
                    </label>
                    <select
                      value={selectedCoachId}
                      onChange={(e) => setSelectedCoachId(Number(e.target.value))}
                      required
                      className="w-full p-2.5 rounded-xl bg-[#090B10] border border-[#343B46] text-sm text-[#E5E9EF]"
                    >
                      {coaches.map((c) => (
                        <option key={c.id} value={c.id} disabled={!c.isAvailable}>
                          {c.fullName} — ({c.activeAthletesCount}/30 {c.isAvailable ? "Available" : "FULL"})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#9FA8B6] mb-1.5">
                      {isRtl ? "ملاحظات إدارية (اختياري):" : "Administrative Notes (Optional):"}
                    </label>
                    <Input
                      type="text"
                      maxLength={500}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder={isRtl ? "سبب التعيين أو إعادة التوزيع..." : "Reason for assignment or transfer..."}
                      className="bg-[#090B10] border-[#343B46] text-[#E5E9EF]"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAssignOpen(false)}
                      disabled={isSubmitting}
                      className="border-[#343B46] text-[#9FA8B6]"
                    >
                      {isRtl ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmitting || !selectedCoachId || !selectedTraineeId}
                      className="bg-[#D6A85F] hover:bg-[#c4974f] text-[#090B10] font-bold"
                    >
                      {isSubmitting ? <Spinner size="sm" className="me-2 text-[#090B10]" /> : null}
                      {isRtl ? "تنفيذ التعيين" : "Confirm Assignment"}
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
