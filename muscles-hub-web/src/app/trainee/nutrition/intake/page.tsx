"use client";

import React, { useState, useEffect } from "react";
import {
  Apple,
  PlusCircle,
  Clock,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Plus,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import {
  getFoodIntakeMeals,
  createFoodIntakeMeal,
  createFoodIntakeLog,
  deleteFoodIntakeMeal,
  deleteFoodIntakeLog,
} from "@/lib/api/trainee";
import { FoodIntakeMeal } from "@/types/trainee";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/spinner";

export default function FoodIntakePage() {
  const { direction } = useLanguage();
  const { user } = useAuth();

  const [intakeMeals, setIntakeMeals] = useState<FoodIntakeMeal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMealModalOpen, setIsMealModalOpen] = useState(false);
  const [isFoodModalOpen, setIsFoodModalOpen] = useState(false);
  const [selectedMealId, setSelectedMealId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // New Meal Form
  const [mealNameSnapshot, setMealNameSnapshot] = useState("Breakfast");
  const [consumedAtUtc, setConsumedAtUtc] = useState(new Date().toISOString().slice(0, 16));
  const [mealNotes, setMealNotes] = useState("");

  // New Food Form
  const [foodNameSnapshot, setFoodNameSnapshot] = useState("");
  const [foodQuantity, setFoodQuantity] = useState("150");
  const [foodUnit, setFoodUnit] = useState("grams");
  const [foodCalories, setFoodCalories] = useState("");
  const [foodProtein, setFoodProtein] = useState("");
  const [foodCarbs, setFoodCarbs] = useState("");
  const [foodFat, setFoodFat] = useState("");

  const refreshIntake = async () => {
    if (!user) return;
    try {
      const data = await getFoodIntakeMeals(user.id);
      const sorted = (data || []).sort(
        (a, b) => new Date(b.consumedAtUtc).getTime() - new Date(a.consumedAtUtc).getTime()
      );
      setIntakeMeals(sorted);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load food intake records";
      setFeedback({ type: "error", text: msg });
    }
  };

  useEffect(() => {
    let active = true;
    if (!user) return;

    (async () => {
      try {
        const data = await getFoodIntakeMeals(user.id);
        if (!active) return;
        const sorted = (data || []).sort(
          (a, b) => new Date(b.consumedAtUtc).getTime() - new Date(a.consumedAtUtc).getTime()
        );
        setIntakeMeals(sorted);
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load food intake records";
        setFeedback({ type: "error", text: msg });
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [user]);

  // Aggregate totals (safe null handling)
  const totalCalories = intakeMeals.reduce(
    (sum, m) =>
      sum +
      (m.foods?.reduce(
        (fSum, f) => fSum + (f.calories !== null && f.calories !== undefined ? Number(f.calories) : 0),
        0
      ) || 0),
    0
  );
  const totalProtein = intakeMeals.reduce(
    (sum, m) => sum + (m.foods?.reduce((fSum, f) => fSum + Number(f.proteinGrams || 0), 0) || 0),
    0
  );
  const totalCarbs = intakeMeals.reduce(
    (sum, m) => sum + (m.foods?.reduce((fSum, f) => fSum + Number(f.carbohydrateGrams || 0), 0) || 0),
    0
  );
  const totalFat = intakeMeals.reduce(
    (sum, m) => sum + (m.foods?.reduce((fSum, f) => fSum + Number(f.fatGrams || 0), 0) || 0),
    0
  );

  const hasUnspecifiedCalories = intakeMeals.some((m) =>
    m.foods?.some((f) => f.calories === null || f.calories === undefined)
  );

  const handleCreateMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFeedback(null);
    setIsSubmitting(true);

    try {
      await createFoodIntakeMeal(user.id, {
        mealNameSnapshot: mealNameSnapshot.trim(),
        consumedAtUtc: new Date(consumedAtUtc).toISOString(),
        notes: mealNotes.trim() || undefined,
      });

      setFeedback({
        type: "success",
        text: direction === "rtl" ? "تم تسجيل الوجبة بنجاح" : "Meal logged successfully.",
      });

      setIsMealModalOpen(false);
      setMealNotes("");
      await refreshIntake();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to log meal";
      setFeedback({ type: "error", text: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMealId) return;
    setFeedback(null);
    setIsSubmitting(true);

    try {
      const parsedCalories = foodCalories.trim() !== "" ? parseFloat(foodCalories) : null;
      const parsedProtein = foodProtein.trim() !== "" ? parseFloat(foodProtein) : 0;
      const parsedCarbs = foodCarbs.trim() !== "" ? parseFloat(foodCarbs) : 0;
      const parsedFat = foodFat.trim() !== "" ? parseFloat(foodFat) : 0;

      await createFoodIntakeLog(selectedMealId, {
        foodNameSnapshot: foodNameSnapshot.trim(),
        quantity: parseFloat(foodQuantity) || 1,
        unit: foodUnit.trim() || "portion",
        calories: parsedCalories,
        proteinGrams: parsedProtein,
        carbohydrateGrams: parsedCarbs,
        fatGrams: parsedFat,
      });

      setFeedback({
        type: "success",
        text: direction === "rtl" ? "تمت إضافة الصنف الغذائي بنجاح" : "Food item added to meal.",
      });

      setIsFoodModalOpen(false);
      setFoodNameSnapshot("");
      setFoodCalories("");
      setFoodProtein("");
      setFoodCarbs("");
      setFoodFat("");
      await refreshIntake();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to add food";
      setFeedback({ type: "error", text: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMeal = async (mealId: number) => {
    if (!user) return;
    if (!confirm(direction === "rtl" ? "هل أنت متأكد من حذف هذه الوجبة؟" : "Delete this meal?")) return;

    try {
      await deleteFoodIntakeMeal(user.id, mealId);
      await refreshIntake();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete meal";
      setFeedback({ type: "error", text: msg });
    }
  };

  const handleDeleteFood = async (foodId: number) => {
    if (!confirm(direction === "rtl" ? "هل أنت متأكد من حذف هذا الصنف؟" : "Delete this food item?")) return;

    try {
      await deleteFoodIntakeLog(foodId);
      await refreshIntake();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete food";
      setFeedback({ type: "error", text: msg });
    }
  };

  return (
    <div className="space-y-6 text-start max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#E5E9EF] tracking-tight flex items-center gap-2">
            <Apple className="w-6 h-6 text-[#D6A85F]" />
            <span>{direction === "rtl" ? "سجل الوجبات والاستهلاك اليومي" : "Daily Food Intake"}</span>
          </h1>
          <p className="text-xs text-[#929BA8] mt-1">
            {direction === "rtl"
              ? "سجل وجباتك وأصناف الطعام الفعلية لحساب إجمالي السعرات والماكروز اليومية بدقة."
              : "Log your actual meals and foods consumed to track calories, protein, carbs, and fats."}
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsMealModalOpen(true)}
          leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
        >
          {direction === "rtl" ? "تسجيل وجبة جديدة" : "Log Meal"}
        </Button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs animate-in fade-in duration-200 ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Daily Aggregate Bar */}
      <div className="p-4 rounded-2xl border border-[#343B46] bg-[#171B23] grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-[#090B10] border border-[#343B46]">
          <span className="text-[10px] text-[#929BA8] font-bold uppercase block">
            {direction === "rtl" ? "إجمالي السعرات" : "Total Calories"}
          </span>
          <span className="text-xl font-black text-[#D6A85F]">
            {totalCalories.toFixed(0)} <span className="text-xs font-normal text-[#929BA8]">kcal</span>
          </span>
          {hasUnspecifiedCalories ? (
            <span
              className="text-[10px] text-[#F59E0B] block mt-0.5 opacity-90 truncate font-semibold"
              title={direction === "rtl" ? "المجموع غير مكتمل لأن بعض الأصناف بدون سعرات" : "Total is partial because some items have unspecified calories"}
            >
              ⚠️ {direction === "rtl" ? "مجموع جزئي (سعرات غير محددة)" : "Partial total (unspecified items)"}
            </span>
          ) : (
            <span className="text-[10px] text-[#AEB7C2] block mt-0.5 opacity-80 truncate">
              {direction === "rtl" ? "مكتمل لجميع الأصناف" : "Complete across all items"}
            </span>
          )}
        </div>

        <div className="p-3 rounded-xl bg-[#090B10] border border-[#343B46]">
          <span className="text-[10px] text-[#929BA8] font-bold uppercase block">
            {direction === "rtl" ? "إجمالي البروتين" : "Total Protein"}
          </span>
          <span className="text-xl font-black text-[#E5E9EF]">
            {totalProtein.toFixed(1)} <span className="text-xs font-normal text-[#929BA8]">g</span>
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#090B10] border border-[#343B46]">
          <span className="text-[10px] text-[#929BA8] font-bold uppercase block">
            {direction === "rtl" ? "إجمالي الكربوهيدرات" : "Total Carbs"}
          </span>
          <span className="text-xl font-black text-[#E5E9EF]">
            {totalCarbs.toFixed(1)} <span className="text-xs font-normal text-[#929BA8]">g</span>
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[#090B10] border border-[#343B46]">
          <span className="text-[10px] text-[#929BA8] font-bold uppercase block">
            {direction === "rtl" ? "إجمالي الدهون" : "Total Fat"}
          </span>
          <span className="text-xl font-black text-[#E5E9EF]">
            {totalFat.toFixed(1)} <span className="text-xs font-normal text-[#929BA8]">g</span>
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <Spinner size="lg" />
          <p className="text-xs text-[#929BA8]">
            {direction === "rtl" ? "جاري تحميل سجل الوجبات..." : "Loading food logs..."}
          </p>
        </div>
      ) : intakeMeals.length === 0 ? (
        <Card className="border-[#343B46] bg-[#171B23]/40 p-8 text-center space-y-4">
          <Apple className="w-12 h-12 text-[#929BA8] mx-auto opacity-40" />
          <div>
            <h3 className="text-base font-bold text-[#E5E9EF]">
              {direction === "rtl" ? "لا توجد وجبات مسجلة اليوم" : "No food intake recorded yet"}
            </h3>
            <p className="text-xs text-[#929BA8] mt-1 max-w-md mx-auto">
              {direction === "rtl"
                ? "ابدأ بتسجيل وجبتك الأولى اليوم (إفطار، غداء، عشاء، أو سناك) مع كميات السعرات والماكروز."
                : "Log your first meal (breakfast, lunch, dinner, or snack) to track your daily nutrition budget."}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsMealModalOpen(true)}
            leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
          >
            {direction === "rtl" ? "تسجيل وجبة الآن" : "Log First Meal"}
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {intakeMeals.map((meal) => {
            const mealCals = meal.foods?.reduce((s, f) => s + Number(f.calories || 0), 0) || 0;
            const mealProtein = meal.foods?.reduce((s, f) => s + Number(f.proteinGrams || 0), 0) || 0;
            const mealCarbs = meal.foods?.reduce((s, f) => s + Number(f.carbohydrateGrams || 0), 0) || 0;
            const mealFat = meal.foods?.reduce((s, f) => s + Number(f.fatGrams || 0), 0) || 0;

            return (
              <Card key={meal.id} className="border-[#343B46] bg-[#171B23] p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#343B46]/70 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-[#E5E9EF]">{meal.mealNameSnapshot}</h3>
                      <Badge variant="champagne" size="sm">
                        {mealCals.toFixed(0)} kcal
                      </Badge>
                      <span className="text-[11px] text-[#929BA8]">
                        (P: {mealProtein.toFixed(0)}g | C: {mealCarbs.toFixed(0)}g | F: {mealFat.toFixed(0)}g)
                      </span>
                    </div>
                    <span className="text-[11px] text-[#929BA8] flex items-center gap-1.5 mt-0.5">
                      <Clock className="w-3 h-3 text-[#D6A85F]" />
                      {new Date(meal.consumedAtUtc).toLocaleTimeString()} —{" "}
                      {new Date(meal.consumedAtUtc).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedMealId(meal.id);
                        setIsFoodModalOpen(true);
                      }}
                      leftIcon={<Plus className="w-3.5 h-3.5 text-[#D6A85F]" />}
                      className="text-xs text-[#D6A85F]"
                    >
                      {direction === "rtl" ? "إضافة صنف" : "Add Food"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteMeal(meal.id)}
                      className="text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Foods list */}
                {meal.foods && meal.foods.length > 0 ? (
                  <div className="divide-y divide-[#343B46]/40 text-xs">
                    {meal.foods.map((food) => (
                      <div key={food.id} className="py-2 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-semibold text-[#E5E9EF]">{food.foodNameSnapshot}</span>
                          <span className="text-[11px] text-[#929BA8] ms-2">
                            ({food.quantity} {food.unit})
                          </span>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-[11px] text-[#AEB7C2] space-x-2 space-x-reverse flex items-center">
                            {food.calories !== null && food.calories !== undefined ? (
                              food.calories > 0 ? (
                                <span className="font-bold text-[#D6A85F]">{food.calories} kcal</span>
                              ) : (
                                <span className="font-bold text-[#AEB7C2]">0 kcal</span>
                              )
                            ) : (
                              <span
                                className="text-[10px] text-[#929BA8] bg-[#222833] px-2 py-0.5 rounded border border-[#343B46]"
                                title={direction === "rtl" ? "لم يتم إدخال سعرات لهذا الصنف" : "Calories not provided"}
                              >
                                {direction === "rtl" ? "السعرات: غير محددة" : "Calories: Unspecified"}
                              </span>
                            )}
                            {(food.proteinGrams > 0 || food.carbohydrateGrams > 0 || food.fatGrams > 0) && (
                              <>
                                <span>•</span>
                                <span>P: {food.proteinGrams}g</span>
                                <span>•</span>
                                <span>C: {food.carbohydrateGrams}g</span>
                                <span>•</span>
                                <span>F: {food.fatGrams}g</span>
                              </>
                            )}
                          </div>
                          <button
                            onClick={() => handleDeleteFood(food.id)}
                            className="text-[#929BA8] hover:text-red-400 transition-colors p-1"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#929BA8] py-2 italic">
                    {direction === "rtl" ? "لم تتم إضافة أصناف بعد لهذه الوجبة." : "No food items added to this meal yet."}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Log Meal Modal */}
      <Modal
        isOpen={isMealModalOpen}
        onClose={() => setIsMealModalOpen(false)}
        title={direction === "rtl" ? "تسجيل وجبة جديدة" : "Log New Meal"}
        description={
          direction === "rtl"
            ? "حدد اسم الوجبة وتوقيت استهلاكها."
            : "Define meal name, timestamp, and optional notes."
        }
      >
        <form onSubmit={handleCreateMeal} className="space-y-4">
          <Input
            label={direction === "rtl" ? "اسم الوجبة *" : "Meal Name *"}
            required
            value={mealNameSnapshot}
            onChange={(e) => setMealNameSnapshot(e.target.value)}
            disabled={isSubmitting}
          />

          <Input
            label={direction === "rtl" ? "توقيت تناول الوجبة *" : "Consumed At *"}
            type="datetime-local"
            required
            value={consumedAtUtc}
            onChange={(e) => setConsumedAtUtc(e.target.value)}
            disabled={isSubmitting}
          />

          <Input
            label={direction === "rtl" ? "ملاحظات إضافية (اختياري)" : "Notes (Optional)"}
            value={mealNotes}
            onChange={(e) => setMealNotes(e.target.value)}
            disabled={isSubmitting}
          />

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#343B46]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsMealModalOpen(false)}
              disabled={isSubmitting}
            >
              {direction === "rtl" ? "إلغاء" : "Cancel"}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              disabled={isSubmitting}
            >
              {direction === "rtl" ? "حفظ الوجبة" : "Save Meal"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Food Item Modal */}
      <Modal
        isOpen={isFoodModalOpen}
        onClose={() => setIsFoodModalOpen(false)}
        title={direction === "rtl" ? "إضافة صنف طعام إلى الوجبة" : "Add Food Item"}
        description={
          direction === "rtl"
            ? "أدخل اسم الصنف الغذائي والكمية ومقدار السعرات والماكروز."
            : "Enter food name, portion size, calories, and macronutrient values."
        }
      >
        <form onSubmit={handleCreateFood} className="space-y-3">
          <Input
            label={direction === "rtl" ? "اسم الصنف *" : "Food Name *"}
            required
            placeholder="e.g. Grilled Chicken Breast"
            value={foodNameSnapshot}
            onChange={(e) => setFoodNameSnapshot(e.target.value)}
            disabled={isSubmitting}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label={direction === "rtl" ? "الكمية *" : "Quantity *"}
              type="number"
              step="0.1"
              required
              value={foodQuantity}
              onChange={(e) => setFoodQuantity(e.target.value)}
              disabled={isSubmitting}
            />

            <Input
              label={direction === "rtl" ? "الوحدة *" : "Unit *"}
              required
              value={foodUnit}
              onChange={(e) => setFoodUnit(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label={direction === "rtl" ? "السعرات (kcal) - اختياري" : "Calories (kcal) - Optional"}
              type="number"
              step="1"
              placeholder={direction === "rtl" ? "اتركه فارغاً إن لم يتوفر" : "Optional (leave blank if unavailable)"}
              value={foodCalories}
              onChange={(e) => setFoodCalories(e.target.value)}
              disabled={isSubmitting}
            />

            <Input
              label={direction === "rtl" ? "البروتين (جرام) - اختياري" : "Protein (g) - Optional"}
              type="number"
              step="0.1"
              placeholder={direction === "rtl" ? "اختياري" : "Optional"}
              value={foodProtein}
              onChange={(e) => setFoodProtein(e.target.value)}
              disabled={isSubmitting}
            />

            <Input
              label={direction === "rtl" ? "الكربوهيدرات (جرام) - اختياري" : "Carbs (g) - Optional"}
              type="number"
              step="0.1"
              placeholder={direction === "rtl" ? "اختياري" : "Optional"}
              value={foodCarbs}
              onChange={(e) => setFoodCarbs(e.target.value)}
              disabled={isSubmitting}
            />

            <Input
              label={direction === "rtl" ? "الدهون (جرام) - اختياري" : "Fat (g) - Optional"}
              type="number"
              step="0.1"
              placeholder={direction === "rtl" ? "اختياري" : "Optional"}
              value={foodFat}
              onChange={(e) => setFoodFat(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <p className="text-xs text-[#929BA8] bg-[#222833] p-2.5 rounded border border-[#343B46]">
            {direction === "rtl"
              ? "ملاحظة: السعرات والقيم الغذائية اختيارية. يمكنك تسجيل الصنف وحصته دون حساب السعرات، وسيتم وسمها كـ «غير محددة»."
              : "Note: Calories and macronutrients are optional. You can log food items and portions without entering calories, and they will be recorded as unspecified."}
          </p>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#343B46]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsFoodModalOpen(false)}
              disabled={isSubmitting}
            >
              {direction === "rtl" ? "إلغاء" : "Cancel"}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              disabled={isSubmitting}
            >
              {direction === "rtl" ? "إضافة الصنف" : "Add Food"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
