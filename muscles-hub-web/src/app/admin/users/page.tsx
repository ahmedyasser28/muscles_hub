"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  UserCheck,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  getAdminTrainees,
  getAdminCoaches,
  promoteTraineeToCoach,
  deleteAdminUser,
} from "@/lib/api/admin";
import { AdminUser } from "@/types/admin";

export default function AdminUsersPage() {
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";
  const Chevron = isRtl ? ArrowLeft : ArrowRight;

  const [isLoading, setIsLoading] = useState(true);
  const [trainees, setTrainees] = useState<AdminUser[]>([]);
  const [coaches, setCoaches] = useState<AdminUser[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "TRAINEES" | "COACHES">("ALL");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modal: Promote
  const [promoteModalOpen, setPromoteModalOpen] = useState(false);
  const [selectedUserForPromotion, setSelectedUserForPromotion] = useState<AdminUser | null>(null);
  const [isPromoting, setIsPromoting] = useState(false);

  // Modal: Delete
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedUserForDeletion, setSelectedUserForDeletion] = useState<AdminUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [, startTransition] = useTransition();

  const loadUsers = async () => {
    try {
      const [tRes, cRes] = await Promise.all([
        getAdminTrainees(),
        getAdminCoaches(),
      ]);
      setTrainees(tRes);
      setCoaches(cRes);
    } catch (err: unknown) {
      console.error("Failed to load users:", err);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load platform users.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    startTransition(() => {
      loadUsers();
    });
  }, []);

  const allUsers: AdminUser[] = [...trainees, ...coaches];

  const filteredUsers = allUsers.filter((u) => {
    if (roleFilter === "TRAINEES" && u.role !== "Trainee") return false;
    if (roleFilter === "COACHES" && u.role !== "Coach") return false;

    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return (
      u.fullName.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      u.id.toString().includes(query)
    );
  });

  const handlePromoteConfirm = async () => {
    if (!selectedUserForPromotion) return;
    setIsPromoting(true);
    setFeedback(null);

    try {
      await promoteTraineeToCoach(selectedUserForPromotion.id);
      setFeedback({
        type: "success",
        text: isRtl
          ? `تمت ترقية ${selectedUserForPromotion.fullName} إلى مدرب بنجاح.`
          : `Successfully promoted ${selectedUserForPromotion.fullName} to Coach.`,
      });
      setPromoteModalOpen(false);
      setSelectedUserForPromotion(null);
      await loadUsers();
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Promotion failed.",
      });
    } finally {
      setIsPromoting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedUserForDeletion) return;
    setIsDeleting(true);
    setFeedback(null);

    try {
      await deleteAdminUser(selectedUserForDeletion.id);
      setFeedback({
        type: "success",
        text: isRtl
          ? `تم حذف الحساب #${selectedUserForDeletion.id} بنجاح.`
          : `Account #${selectedUserForDeletion.id} successfully deleted.`,
      });
      setDeleteModalOpen(false);
      setSelectedUserForDeletion(null);
      await loadUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Account deletion failed.";
      setFeedback({
        type: "error",
        text: msg,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
          {/* Breadcrumb & Navigation */}
          <div className="flex items-center gap-2 text-xs text-[#929BA8] text-start">
            <Link href="/admin" className="hover:text-[#D6A85F] transition-colors">
              {isRtl ? "لوحة الإدارة" : "Admin Dashboard"}
            </Link>
            <Chevron className="w-3 h-3" />
            <span className="text-[#E5E9EF] font-semibold">
              {isRtl ? "إدارة المستخدمين" : "User Management"}
            </span>
          </div>

          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#343B46] text-start">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="champagne" size="sm">
                  {isRtl ? "سجل الحسابات" : "Directory"}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {allUsers.length} {isRtl ? "مستخدمين" : "Total Users"}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
                {isRtl ? "إدارة المستخدمين وترقية المدربين" : "User Management & Role Promotion"}
              </h1>
              <p className="text-sm text-[#929BA8]">
                {isRtl
                  ? "استعراض حسابات الرياضيين والمدربين، وترقية المتدربين لرتبة مدرب، وإدارة الحسابات عبر واجهة الإدارة."
                  : "List verified platform accounts, promote eligible trainees to coach, and manage administrative accounts."}
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsLoading(true);
                loadUsers();
              }}
              disabled={isLoading}
              leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />}
            >
              {isRtl ? "تحديث" : "Refresh"}
            </Button>
          </div>

          {/* Feedback Notice */}
          {feedback && (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-xs animate-in fade-in duration-200 ${
                feedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-red-500/10 border-red-500/30 text-red-400"
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
              <button onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
                ✕
              </button>
            </div>
          )}

          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="max-w-md w-full">
              <Input
                placeholder={isRtl ? "بحث بالاسم، البريد الإلكتروني، أو المعرف..." : "Search by name, email, or user ID..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="w-4 h-4 text-[#929BA8]" />}
              />
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {(["ALL", "TRAINEES", "COACHES"] as const).map((rf) => (
                <button
                  key={rf}
                  onClick={() => setRoleFilter(rf)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    roleFilter === rf
                      ? "bg-[#222833] text-[#D6A85F] border border-[#D6A85F]/40 shadow-sm"
                      : "bg-[#171B23] text-[#929BA8] border border-[#343B46] hover:text-[#E5E9EF]"
                  }`}
                >
                  {rf === "ALL" && (isRtl ? `الكل (${allUsers.length})` : `All (${allUsers.length})`)}
                  {rf === "TRAINEES" && (isRtl ? `الرياضيون (${trainees.length})` : `Trainees (${trainees.length})`)}
                  {rf === "COACHES" && (isRtl ? `المدربون (${coaches.length})` : `Coaches (${coaches.length})`)}
                </button>
              ))}
            </div>
          </div>

          {/* Users Table / List */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p className="text-sm text-[#929BA8]">
                {isRtl ? "جاري تحميل المستخدمين من خادم .NET..." : "Loading users from Identity API..."}
              </p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <Card className="bg-[#171B23] border-[#343B46] text-center p-12">
              <Users className="w-12 h-12 text-[#929BA8] mx-auto opacity-40 mb-3" />
              <h3 className="text-lg font-bold text-[#E5E9EF]">
                {isRtl ? "لم يتم العثور على مستخدمين" : "No Users Found"}
              </h3>
              <p className="text-sm text-[#929BA8] max-w-md mx-auto mt-1 mb-4">
                {isRtl
                  ? "جرّب تغيير عبارة البحث أو الفلتر المحدد."
                  : "Try adjusting your search criteria or role filters."}
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setRoleFilter("ALL");
                }}
              >
                {isRtl ? "إعادة ضبط البحث" : "Reset Filter"}
              </Button>
            </Card>
          ) : (
            <Card className="bg-[#171B23] border-[#343B46] overflow-hidden text-start">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#090B10] text-[#929BA8] border-b border-[#343B46]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">{isRtl ? "المعرف" : "ID"}</th>
                      <th className="py-3 px-4 font-semibold">{isRtl ? "الاسم الكامل" : "Full Name"}</th>
                      <th className="py-3 px-4 font-semibold">{isRtl ? "البريد الإلكتروني" : "Email Address"}</th>
                      <th className="py-3 px-4 font-semibold">{isRtl ? "الرتبة / الدور" : "Role"}</th>
                      <th className="py-3 px-4 font-semibold text-end">{isRtl ? "الإجراءات" : "Actions"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#343B46]/60">
                    {filteredUsers.map((u) => {
                      const isCoach = u.role === "Coach";
                      return (
                        <tr
                          key={`${u.role}-${u.id}`}
                          className="hover:bg-[#222833]/40 transition-colors"
                        >
                          <td className="py-3.5 px-4 text-[#929BA8] font-mono">#{u.id}</td>
                          <td className="py-3.5 px-4 font-semibold text-[#E5E9EF]">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`w-8 h-8 rounded-full border flex items-center justify-center font-bold text-xs ${
                                  isCoach
                                    ? "bg-[#D6A85F]/15 border-[#D6A85F]/40 text-[#D6A85F]"
                                    : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                }`}
                              >
                                {u.fullName.slice(0, 2).toUpperCase()}
                              </div>
                              <span>{u.fullName}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#AEB7C2]">{u.email}</td>
                          <td className="py-3.5 px-4">
                            {isCoach ? (
                              <Badge variant="champagne" size="sm" dot>
                                Coach
                              </Badge>
                            ) : (
                              <Badge variant="success" size="sm" dot>
                                Trainee
                              </Badge>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-end">
                            <div className="flex items-center justify-end gap-2">
                              {!isCoach && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedUserForPromotion(u);
                                    setPromoteModalOpen(true);
                                  }}
                                  leftIcon={<UserPlus className="w-3.5 h-3.5" />}
                                  className="text-xs py-1 px-2.5"
                                >
                                  {isRtl ? "ترقية لمدرب" : "Make Coach"}
                                </Button>
                              )}

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedUserForDeletion(u);
                                  setDeleteModalOpen(true);
                                }}
                                title={isRtl ? "حذف الحساب" : "Delete Account"}
                                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-1.5"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Modal: Promote Trainee to Coach */}
          {promoteModalOpen && selectedUserForPromotion && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="w-full max-w-md rounded-2xl border border-[#343B46] bg-[#171B23] p-6 shadow-2xl space-y-4 text-start animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-[#D6A85F]" />
                    <h3 className="text-base font-bold text-[#E5E9EF]">
                      {isRtl ? "تأكيد ترقية المتدرب إلى مدرب" : "Promote Trainee to Coach"}
                    </h3>
                  </div>
                  <button
                    onClick={() => setPromoteModalOpen(false)}
                    className="p-1 rounded-lg text-[#929BA8] hover:text-[#E5E9EF]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-[#222833]/60 border border-[#343B46] space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#929BA8]">{isRtl ? "المستخدم:" : "User:"}</span>
                    <span className="text-[#E5E9EF] font-bold">{selectedUserForPromotion.fullName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#929BA8]">{isRtl ? "البريد الإلكتروني:" : "Email:"}</span>
                    <span className="text-[#AEB7C2]">{selectedUserForPromotion.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#929BA8]">{isRtl ? "المعرف:" : "User ID:"}</span>
                    <span className="font-mono text-[#D6A85F]">#{selectedUserForPromotion.id}</span>
                  </div>
                </div>

                <p className="text-xs text-[#929BA8] leading-relaxed">
                  {isRtl
                    ? "عند ترقية هذا المستخدم، ستتم إزالة دور المتدرب ومنحه صلاحيات المدرب المعتمد، مما يمكنه من تصميم الخطط التدريبية وفحوصات InBody للرياضيين."
                    : "Promoting this account will revoke the Trainee role and grant Coach authorization, enabling coaching plan creation and InBody management."}
                </p>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPromoteModalOpen(false)}
                    disabled={isPromoting}
                  >
                    {isRtl ? "إلغاء" : "Cancel"}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handlePromoteConfirm}
                    disabled={isPromoting}
                    isLoading={isPromoting}
                  >
                    {isRtl ? "تأكيد الترقية" : "Confirm Promotion"}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Modal: Delete Account */}
          {deleteModalOpen && selectedUserForDeletion && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-[#171B23] p-6 shadow-2xl space-y-4 text-start animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-5 h-5 text-red-400" />
                    <h3 className="text-base font-bold text-red-400">
                      {isRtl ? "حذف حساب المستخدم" : "Delete User Account"}
                    </h3>
                  </div>
                  <button
                    onClick={() => setDeleteModalOpen(false)}
                    className="p-1 rounded-lg text-[#929BA8] hover:text-[#E5E9EF]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs space-y-1.5 text-red-300">
                  <p className="font-bold">
                    {isRtl
                      ? `هل أنت متأكد من حذف حساب ${selectedUserForDeletion.fullName}؟`
                      : `Are you sure you want to delete ${selectedUserForDeletion.fullName}?`}
                  </p>
                  <p className="text-[11px] opacity-80">
                    {isRtl
                      ? "وفق قواعد الخادم: الحسابات التي تمتلك خططاً تدريبية أو تمارين أو سجلات تاريخية لا يمكن حذفها مباشرة حفاظاً على سلامة البيانات."
                      : "Backend rule: Accounts with existing coaching plans, exercises, or workout history cannot be deleted directly to preserve integrity."}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#343B46]">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteModalOpen(false)}
                    disabled={isDeleting}
                  >
                    {isRtl ? "إلغاء" : "Cancel"}
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleDeleteConfirm}
                    disabled={isDeleting}
                    isLoading={isDeleting}
                  >
                    {isRtl ? "حذف الحساب" : "Delete Account"}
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
