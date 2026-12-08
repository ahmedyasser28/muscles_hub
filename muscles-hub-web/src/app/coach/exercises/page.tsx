"use client";

import React, { useState, useEffect, useTransition } from "react";
import {
  Dumbbell,
  Search,
  PlusCircle,
  Edit2,
  Trash2,
  AlertTriangle,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { getExercises, createExercise, updateExercise, deleteExercise } from "@/lib/api/coach";
import { Exercise } from "@/types/coach";

export default function CoachExercisesPage() {
  const { direction } = useLanguage();
  const isRtl = direction === "rtl";

  const [isLoading, setIsLoading] = useState(true);
  const [, startTransition] = useTransition();

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadData() {
    try {
      const data = await getExercises();
      setExercises(data);
    } catch (err) {
      console.error("Failed to load exercises:", err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    startTransition(() => {
      loadData();
    });
  }, []);

  function handleOpenCreate() {
    setEditingExercise(null);
    setFormName("");
    setFormDescription("");
    setFormError("");
    setModalOpen(true);
  }

  function handleOpenEdit(ex: Exercise) {
    setEditingExercise(ex);
    setFormName(ex.name);
    setFormDescription(ex.description || "");
    setFormError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError(isRtl ? "اسم التمرين مطلوب." : "Exercise name is required.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      if (editingExercise) {
        await updateExercise(editingExercise.id, {
          name: formName.trim(),
          description: formDescription.trim() || undefined,
        });
      } else {
        await createExercise({
          name: formName.trim(),
          description: formDescription.trim() || undefined,
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save exercise";
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm(isRtl ? "هل أنت متأكد من حذف هذا التمرين؟" : "Are you sure you want to delete this exercise?")) {
      return;
    }
    try {
      await deleteExercise(id);
      await loadData();
    } catch (err) {
      console.error("Failed to delete exercise:", err);
      alert(isRtl ? "تعذر حذف التمرين. قد يكون مرتبطاً بخطط تدريبية." : "Cannot delete exercise. It may be prescribed in active plans.");
    }
  }

  const filteredExercises = exercises.filter(
    (ex) =>
      ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ex.description && ex.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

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
                  {isRtl ? "مكتبة التمارين" : "Exercise Library"}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {exercises.length} {isRtl ? "تمرين" : "Exercises"}
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E5E9EF] tracking-tight">
                {isRtl ? "قاعدة بيانات التمارين التدريبية" : "Exercise Knowledge Base"}
              </h1>
              <p className="text-sm text-[#929BA8]">
                {isRtl
                  ? "إنشاء وإدارة التمارين لتضمينها في البرامج التدريبية وتحديد المجموعات والأوزان."
                  : "Create, maintain, and categorize exercises to prescribe sets, reps, and target weights in coaching plans."}
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenCreate}
              leftIcon={<PlusCircle className="w-4 h-4" />}
            >
              {isRtl ? "إضافة تمرين جديد" : "New Exercise"}
            </Button>
          </div>

          {/* Search Bar */}
          <div className="max-w-md">
            <Input
              placeholder={isRtl ? "بحث في التمارين..." : "Search exercises by name or description..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4 text-[#929BA8]" />}
            />
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4">
              <Spinner size="lg" className="text-[#D6A85F]" />
              <p className="text-sm text-[#929BA8]">
                {isRtl ? "جاري تحميل التمارين..." : "Loading exercise repository..."}
              </p>
            </div>
          ) : filteredExercises.length === 0 ? (
            <Card className="bg-[#171B23] border-[#343B46] text-center p-12">
              <Dumbbell className="w-12 h-12 text-[#929BA8] mx-auto opacity-40 mb-3" />
              <h3 className="text-lg font-bold text-[#E5E9EF]">
                {isRtl ? "لم يتم العثور على تمارين" : "No Exercises Found"}
              </h3>
              <p className="text-sm text-[#929BA8] max-w-md mx-auto mt-1 mb-6">
                {isRtl
                  ? "أضف التمارين المفضلة إلى مكتبتك لتتمكن من جدولتها في خطط المتدربين."
                  : "Add exercises to your coaching library to prescribe them in structured coaching plans."}
              </p>
              <Button variant="primary" size="sm" onClick={handleOpenCreate}>
                {isRtl ? "إضافة أول تمرين" : "Add First Exercise"}
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredExercises.map((ex) => (
                <Card
                  key={ex.id}
                  className="bg-[#171B23] border-[#343B46] hover:border-[#D6A85F]/50 transition-all flex flex-col justify-between"
                >
                  <CardHeader className="p-5 pb-3 text-start">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F] shrink-0">
                        <Dumbbell className="w-4 h-4" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(ex)}
                          className="p-1.5 rounded-lg text-[#929BA8] hover:text-[#D6A85F] hover:bg-[#222833] transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(ex.id)}
                          className="p-1.5 rounded-lg text-[#929BA8] hover:text-red-400 hover:bg-[#222833] transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <CardTitle className="text-base font-bold text-[#E5E9EF] mt-2">
                      {ex.name}
                    </CardTitle>
                    <CardDescription className="text-xs text-[#929BA8] mt-1 line-clamp-3">
                      {ex.description || (isRtl ? "لا يوجد وصف مدخل لهذا التمرين." : "No description provided.")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-5 pt-0 border-t border-[#343B46]/40 flex items-center justify-between text-[11px] text-[#AEB7C2]">
                    <span>ID: #{ex.id}</span>
                    <span className="text-[#D6A85F]">{isRtl ? "جاهز للربط بالخطط" : "Plan-ready"}</span>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Modal Create/Edit Exercise */}
          {modalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <div className="w-full max-w-lg rounded-2xl border border-[#343B46] bg-[#171B23] p-6 shadow-2xl space-y-5 text-start animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-[#343B46] pb-3">
                  <h3 className="text-lg font-bold text-[#E5E9EF] flex items-center gap-2">
                    <Dumbbell className="w-5 h-5 text-[#D6A85F]" />
                    <span>
                      {editingExercise
                        ? isRtl ? "تعديل التمرين" : "Edit Exercise"
                        : isRtl ? "إضافة تمرين جديد" : "New Exercise"}
                    </span>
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
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#E5E9EF]">
                      {isRtl ? "اسم التمرين *" : "Exercise Name *"}
                    </label>
                    <Input
                      placeholder={isRtl ? "مثال: Barbell Bench Press" : "e.g. Barbell Bench Press"}
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#E5E9EF]">
                      {isRtl ? "الوصف والإرشادات" : "Description & Technique Notes"}
                    </label>
                    <textarea
                      rows={3}
                      className="w-full rounded-xl border border-[#343B46] bg-[#090B10] px-3.5 py-2.5 text-sm text-[#E5E9EF] placeholder-[#929BA8] focus:border-[#D6A85F] focus:outline-none transition-colors"
                      placeholder={
                        isRtl
                          ? "ملاحظات الأداء والعضلات المستهدفة..."
                          : "Execution tips, target muscle group, setup..."
                      }
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                    />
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
                      {editingExercise
                        ? isRtl ? "حفظ التعديلات" : "Save Changes"
                        : isRtl ? "إنشاء التمرين" : "Create Exercise"}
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
