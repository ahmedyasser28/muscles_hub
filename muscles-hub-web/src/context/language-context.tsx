"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Language = "en" | "ar";
export type Direction = "ltr" | "rtl";

export interface Translations {
  appName: string;
  tagline: string;
  navDashboard: string;
  navWorkouts: string;
  navNutrition: string;
  navExercises: string;
  navUsers: string;
  navSettings: string;
  navProfile: string;
  statusOnline: string;
  statusChecking: string;
  statusOffline: string;
  backendConnected: string;
  backendDisconnected: string;
  backendTitle: string;
  backendSubtitle: string;
  endpointUrl: string;
  checkApiButton: string;
  apiHealthOk: string;
  apiHealthFail: string;
  toggleLanguage: string;
  switchToArabic: string;
  switchToEnglish: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  milestone1Badge: string;
  milestone1Desc: string;
  darkThemeBadge: string;
  bilingualBadge: string;
  proxyBadge: string;
  componentsTitle: string;
  componentsSubtitle: string;
  sampleButtonPrimary: string;
  sampleButtonSecondary: string;
  sampleButtonOutline: string;
  sampleButtonDanger: string;
  sampleInputLabel: string;
  sampleInputPlaceholder: string;
  sampleInputHelper: string;
  sampleCardTitle: string;
  sampleCardDesc: string;
  sampleCardBody: string;
  sampleBadgeSuccess: string;
  sampleBadgeWarning: string;
  sampleBadgeDanger: string;
  sampleBadgeInfo: string;
  openModalButton: string;
  modalTitle: string;
  modalDescription: string;
  modalConfirm: string;
  modalCancel: string;
  tabOverview: string;
  tabArchitecture: string;
  tabSecurity: string;
  archTitle: string;
  archBackendDesc: string;
  archFrontendDesc: string;
  secTitle: string;
  secRule1: string;
  secRule2: string;
  secRule3: string;
  footerRights: string;
  loadingMessage: string;
  errorTitle: string;
  errorDesc: string;
  retryButton: string;
  pageNotFoundTitle: string;
  pageNotFoundDesc: string;
  backToHome: string;
  navLogin: string;
  navRegister: string;
  navLogout: string;
  loginTitle: string;
  loginSubtitle: string;
  loginEmailLabel: string;
  loginEmailPlaceholder: string;
  loginPasswordLabel: string;
  loginPasswordPlaceholder: string;
  loginSubmit: string;
  loginLoading: string;
  loginNoAccount: string;
  loginRegisterLink: string;
  registerTitle: string;
  registerSubtitle: string;
  registerFullNameLabel: string;
  registerFullNamePlaceholder: string;
  registerConfirmPasswordLabel: string;
  registerConfirmPasswordPlaceholder: string;
  registerSubmit: string;
  registerLoading: string;
  registerHaveAccount: string;
  registerLoginLink: string;
  registerTraineeNotice: string;
  registerPasswordMismatch: string;
  unauthorizedTitle: string;
  unauthorizedDesc: string;
  unauthorizedReturn: string;
  roleAdmin: string;
  roleCoach: string;
  roleTrainee: string;
  welcomeBack: string;
}

const translations: Record<Language, Translations> = {
  en: {
    appName: "Muscles Hub",
    tagline: "Professional Fitness & Nutrition Management Platform",
    navDashboard: "Dashboard",
    navWorkouts: "Workouts",
    navNutrition: "Nutrition",
    navExercises: "Exercises",
    navUsers: "User Directory",
    navSettings: "Settings",
    navProfile: "My Profile",
    statusOnline: "Connected",
    statusChecking: "Testing Connection...",
    statusOffline: "Offline",
    backendConnected: "Connected to .NET 10 Web API",
    backendDisconnected: "Backend API Unreachable",
    backendTitle: ".NET 10 Backend Integration",
    backendSubtitle: "Next.js reverse proxy routing through /backend-api to protect credentials and solve CORS.",
    endpointUrl: "Target Backend URL",
    checkApiButton: "Test API Health",
    apiHealthOk: "API responded with HTTP 200 OK via Next.js Proxy",
    apiHealthFail: "Unable to reach backend endpoint",
    toggleLanguage: "العربية",
    switchToArabic: "تبديل إلى العربية",
    switchToEnglish: "Switch to English",
    welcomeTitle: "Muscles Hub Web Foundation",
    welcomeSubtitle: "Engineered with Next.js App Router, TypeScript, and the Metallic Night visual identity.",
    milestone1Badge: "Milestone 1 Ready",
    milestone1Desc: "Foundation architecture verified: Metallic Night palette, Dark Cinematic style, Arabic/English RTL switching, reusable components, and API proxy.",
    darkThemeBadge: "Dark Cinematic",
    bilingualBadge: "Bilingual LTR / RTL",
    proxyBadge: "Secure API Proxy",
    componentsTitle: "UI Component System",
    componentsSubtitle: "Consistent, accessible components built specifically for gym management workflows.",
    sampleButtonPrimary: "Primary Action",
    sampleButtonSecondary: "Secondary Action",
    sampleButtonOutline: "Outline Button",
    sampleButtonDanger: "Destructive Action",
    sampleInputLabel: "Trainee Search / ID",
    sampleInputPlaceholder: "Enter trainee name or member code...",
    sampleInputHelper: "Bilingual-ready input with RTL text alignment and icon positioning.",
    sampleCardTitle: "Workout & Coaching Suite",
    sampleCardDesc: "Active training plans and performance tracking.",
    sampleCardBody: "Tracks real-time workout logs, supersets, RPE ratings, and coach feedback.",
    sampleBadgeSuccess: "Active Plan",
    sampleBadgeWarning: "InBody Pending",
    sampleBadgeDanger: "Missed Session",
    sampleBadgeInfo: "Rest Day",
    openModalButton: "Open Dialog Preview",
    modalTitle: "Foundation Verification Dialog",
    modalDescription: "This modal confirms dialog focus trap, keyboard navigation (Escape to close), backdrop blur, and full RTL layout alignment.",
    modalConfirm: "Understood",
    modalCancel: "Dismiss",
    tabOverview: "System Overview",
    tabArchitecture: "API Architecture",
    tabSecurity: "Security Rules",
    archTitle: "Robust Full-Stack Architecture",
    archBackendDesc: ".NET 10 Web API with SQL Server, ASP.NET Core Identity, JWT authentication, and Entity Framework Core.",
    archFrontendDesc: "Next.js App Router with TypeScript strict mode, Tailwind CSS v4, and HttpOnly cookie preparation.",
    secTitle: "Strict Security Principles",
    secRule1: "Zero token exposure: No JWT tokens in localStorage or sessionStorage.",
    secRule2: "Prepared for Milestone 2: Server-side HttpOnly cookie session management.",
    secRule3: "Client-side roles are strictly for UI rendering; authorization is always enforced by the backend.",
    footerRights: "All rights reserved. Designed for fitness coaches and athletes.",
    loadingMessage: "Loading platform assets...",
    errorTitle: "Something went wrong",
    errorDesc: "An unexpected error occurred while rendering this interface component.",
    retryButton: "Try Again",
    pageNotFoundTitle: "Page Not Found",
    pageNotFoundDesc: "The requested route does not exist in Muscles Hub Web.",
    backToHome: "Return to Home",
    navLogin: "Sign In",
    navRegister: "Create Account",
    navLogout: "Sign Out",
    loginTitle: "Sign in to Muscles Hub",
    loginSubtitle: "Enter your credentials to access your fitness coaching portal.",
    loginEmailLabel: "Email Address",
    loginEmailPlaceholder: "name@example.com",
    loginPasswordLabel: "Password",
    loginPasswordPlaceholder: "••••••••",
    loginSubmit: "Sign In",
    loginLoading: "Authenticating...",
    loginNoAccount: "Don't have an account?",
    loginRegisterLink: "Create Trainee Account",
    registerTitle: "Join Muscles Hub",
    registerSubtitle: "Start your structured fitness journey today. Instant trainee membership registration.",
    registerFullNameLabel: "Full Name",
    registerFullNamePlaceholder: "Alex Morgan",
    registerConfirmPasswordLabel: "Confirm Password",
    registerConfirmPasswordPlaceholder: "••••••••",
    registerSubmit: "Create Trainee Account",
    registerLoading: "Registering...",
    registerHaveAccount: "Already registered?",
    registerLoginLink: "Sign in here",
    registerTraineeNotice: "Public registration assigns Trainee access. Coach accounts are provisioned by club administrators.",
    registerPasswordMismatch: "Passwords do not match",
    unauthorizedTitle: "Access Restricted (403)",
    unauthorizedDesc: "You do not have the required permissions to view this resource. Contact your administrator if you believe this is an error.",
    unauthorizedReturn: "Return to Safe Area",
    roleAdmin: "Administrator",
    roleCoach: "Coach",
    roleTrainee: "Trainee",
    welcomeBack: "Welcome back",
  },
  ar: {
    appName: "عضلات هاب (Muscles Hub)",
    tagline: "منصة الإدارة الاحترافية للتمارين والتغذية الرياضية",
    navDashboard: "لوحة التحكم",
    navWorkouts: "التمارين والخطط",
    navNutrition: "إدارة التغذية",
    navExercises: "دليل التمارين",
    navUsers: "دليل المستخدمين",
    navSettings: "الإعدادات",
    navProfile: "الملف الشخصي",
    statusOnline: "متصل بالخادم",
    statusChecking: "جاري فحص الاتصال...",
    statusOffline: "غير متصل",
    backendConnected: "متصل بنجاح مع واجهة برمجية .NET 10",
    backendDisconnected: "تعذر الاتصال بالخادم الخلفي",
    backendTitle: "الربط مع خادم .NET 10 الخلفي",
    backendSubtitle: "وسيط Next.js البرمجي يمرر الطلبات عبر /backend-api لحماية بيانات الاعتماد وتخطي قيود CORS.",
    endpointUrl: "عنوان الخادم المستهدف",
    checkApiButton: "فحص حالة الاتصال",
    apiHealthOk: "تم استلام رد ناجح HTTP 200 عبر الوسيط البرمجي",
    apiHealthFail: "فشل الوصول إلى الخادم الخلفي",
    toggleLanguage: "English",
    switchToArabic: "تبديل إلى العربية",
    switchToEnglish: "Switch to English",
    welcomeTitle: "بنية منصة عضلات هاب",
    welcomeSubtitle: "مصممة بنظام Next.js App Router مع TypeScript وهوية الليل المعدني (Metallic Night) ونمط سينمائي داكن.",
    milestone1Badge: "المرحلة الأولى جاهزة",
    milestone1Desc: "تم التحقق من البنية التأسيسية: لوحة ألوان الليل المعدني، النمط السينمائي الداكن، دعم اللغتين والاتجاهين LTR/RTL، والمكونات البرمجية والوسيط.",
    darkThemeBadge: "سينمائي داكن (Dark Cinematic)",
    bilingualBadge: "ثنائية اللغة LTR / RTL",
    proxyBadge: "وسيط برمجي آمن",
    componentsTitle: "نظام المكونات القابلة لإعادة الاستخدام",
    componentsSubtitle: "مكونات متناسقة وعالية الأداء تم بناؤها خصيصاً لسير العمل في النوادي الرياضية والتدريب.",
    sampleButtonPrimary: "إجراء رئيسي",
    sampleButtonSecondary: "إجراء ثانوي",
    sampleButtonOutline: "زر بإطار",
    sampleButtonDanger: "إجراء تحذيري",
    sampleInputLabel: "بحث عن متدرب / المعرف",
    sampleInputPlaceholder: "أدخل اسم المتدرب أو رقم العضوية...",
    sampleInputHelper: "حقل إدخال يدعم العربية بالكامل مع اتجاه الكتابة وضبط الأيقونات لليمين.",
    sampleCardTitle: "حزمة التدريب والتمارين",
    sampleCardDesc: "إدارة الخطط التدريبية النشطة ومتابعة الأداء.",
    sampleCardBody: "تسجيل فوري لجلسات التدريب، التكرارات، مجموعات السوبرست، وتقييمات المدرب.",
    sampleBadgeSuccess: "خطة نشطة",
    sampleBadgeWarning: "فحص InBody معلق",
    sampleBadgeDanger: "جلسة فائتة",
    sampleBadgeInfo: "يوم راحة",
    openModalButton: "عرض النافذة المنبثقة",
    modalTitle: "نافذة التحقق من النظام",
    modalDescription: "تؤكد هذه النافذة انضباط الانتقال، إمكانية الإغلاق بزر الهروب Escape، وتوافق الاتجاه العربي بالكامل.",
    modalConfirm: "تم الاطلاع",
    modalCancel: "إلغاء",
    tabOverview: "نظرة عامة",
    tabArchitecture: "معمارية الربط",
    tabSecurity: "قواعد الأمان",
    archTitle: "بنية برمجية متكاملة وقوية",
    archBackendDesc: "خادم .NET 10 Web API مع SQL Server وASP.NET Core Identity ومصادقة JWT وEF Core.",
    archFrontendDesc: "واجهة Next.js App Router بنمط TypeScript الصارم، وتنسيق Tailwind CSS v4 مع التحضير لكوكيز HttpOnly.",
    secTitle: "مبادئ الأمان الصارمة",
    secRule1: "انعدام كشف التوكن: لا يتم تخزين توكنات JWT في localStorage أو sessionStorage.",
    secRule2: "جاهز للمرحلة الثانية: إدارة الجلسات عبر كوكيز HttpOnly المحمية على مستوى الخادم.",
    secRule3: "أدوار المستخدم بالواجهة للعرض فقط؛ صلاحيات التحقق تنفذ دائماً على الخادم الخلفي.",
    footerRights: "جميع الحقوق محفوظة. صُمم للمدربين والرياضيين.",
    loadingMessage: "جاري تحميل عناصر المنصة...",
    errorTitle: "حدث خطأ غير متوقع",
    errorDesc: "حدث خلل أثناء تصيير واجهة هذا الجزء من المنصة.",
    retryButton: "إعادة المحاولة",
    pageNotFoundTitle: "الصفحة غير موجودة",
    pageNotFoundDesc: "المسار المطلوب غير متوفر في منصة عضلات هاب.",
    backToHome: "العودة للرئيسية",
    navLogin: "تسجيل الدخول",
    navRegister: "إنشاء حساب",
    navLogout: "تسجيل الخروج",
    loginTitle: "تسجيل الدخول إلى عضلات هاب",
    loginSubtitle: "أدخل بيانات الاعتماد الخاصة بك للوصول إلى لوحة التدريب الرياضية.",
    loginEmailLabel: "البريد الإلكتروني",
    loginEmailPlaceholder: "name@example.com",
    loginPasswordLabel: "كلمة المرور",
    loginPasswordPlaceholder: "••••••••",
    loginSubmit: "تسجيل الدخول",
    loginLoading: "جاري التحقق والمصادقة...",
    loginNoAccount: "ليس لديك حساب؟",
    loginRegisterLink: "سجّل كمتدرب جديد",
    registerTitle: "انضم إلى عضلات هاب",
    registerSubtitle: "ابدأ رحلتك التدريبية اليوم. تسجيل فوري لعضوية المتدربين الرياضيين.",
    registerFullNameLabel: "الاسم الكامل",
    registerFullNamePlaceholder: "محمد أحمد",
    registerConfirmPasswordLabel: "تأكيد كلمة المرور",
    registerConfirmPasswordPlaceholder: "••••••••",
    registerSubmit: "إنشاء حساب متدرب",
    registerLoading: "جاري التسجيل وإنشاء الحساب...",
    registerHaveAccount: "هل لديك حساب بالفعل؟",
    registerLoginLink: "سجّل دخولك من هنا",
    registerTraineeNotice: "التسجيل المتاح مخصص لعضوية المتدربين فقط. حسابات المدربين يتم إنشاؤها عبر الإدارة.",
    registerPasswordMismatch: "كلمتا المرور غير متطابقتين",
    unauthorizedTitle: "غير مصرح بالدخول (403)",
    unauthorizedDesc: "ليس لديك الصلاحيات الكافية للوصول إلى هذه الصفحة. يرجى التواصل مع الإدارة إذا كنت تعتقد أن هذا خطأ.",
    unauthorizedReturn: "العودة إلى منطقة آمنة",
    roleAdmin: "مدير النظام",
    roleCoach: "مدرب",
    roleTrainee: "متدرب",
    welcomeBack: "مرحباً بعودتك",
  },
};

interface LanguageContextType {
  language: Language;
  direction: Direction;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== "undefined") {
      try {
        const params = new URLSearchParams(window.location.search);
        const queryLang = params.get("lang");
        if (queryLang === "ar" || queryLang === "en") {
          return queryLang;
        }
        const saved = localStorage.getItem("muscles_hub_lang") as Language | null;
        if (saved === "en" || saved === "ar") {
          return saved;
        }
      } catch {
        // Ignore
      }
    }
    return "en";
  });

  const direction: Direction = language === "ar" ? "rtl" : "ltr";

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("muscles_hub_lang", lang);
    } catch {
      // Ignore
    }
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      document.documentElement.setAttribute("lang", lang);
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === "en" ? "ar" : "en");
  };

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("dir", direction);
      document.documentElement.setAttribute("lang", language);
    }
  }, [language, direction]);

  return (
    <LanguageContext.Provider
      value={{
        language,
        direction,
        setLanguage,
        toggleLanguage,
        t: translations[language],
      }}
    >
      <div dir={direction} className={direction === "rtl" ? "font-[Cairo,sans-serif]" : "font-sans"}>
        {children}
      </div>
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
