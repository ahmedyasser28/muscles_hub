"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Server,
  ShieldCheck,
  Sparkles,
  Layers,
  Search,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { useAuth } from "@/context/auth-context";
import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Tabs, TabsList, TabTrigger, TabContent } from "@/components/ui/tabs";

interface HealthStatus {
  checked: boolean;
  ok: boolean;
  status: number;
  message: string;
  timestamp?: string;
  backendUrl?: string;
}

export default function HomePage() {
  const { t, direction } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [healthStatus, setHealthStatus] = useState<HealthStatus>({
    checked: false,
    ok: false,
    status: 0,
    message: t.statusChecking,
  });
  const [isCheckingApi, setIsCheckingApi] = useState(false);

  const checkApiHealth = async () => {
    setIsCheckingApi(true);
    try {
      const res = await fetch("/api/health");
      const data = await res.json();
      setHealthStatus({
        checked: true,
        ok: data.ok,
        status: data.status,
        message: data.message,
        timestamp: data.timestamp,
        backendUrl: data.backendUrl,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Network error";
      setHealthStatus({
        checked: true,
        ok: false,
        status: 500,
        message: msg,
      });
    } finally {
      setIsCheckingApi(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setHealthStatus({
            checked: true,
            ok: data.ok,
            status: data.status,
            message: data.message,
            timestamp: data.timestamp,
            backendUrl: data.backendUrl,
          });
        }
      })
      .catch((err: unknown) => {
        if (active) {
          const msg = err instanceof Error ? err.message : "Network error";
          setHealthStatus({
            checked: true,
            ok: false,
            status: 500,
            message: msg,
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-[#E5E9EF]">
      <Navbar />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-8 overflow-y-auto">
          {/* Hero Header — Dark Cinematic Style */}
          <div className="rounded-2xl border border-[#343B46] bg-gradient-to-br from-[#171B23] via-[#171B23]/95 to-[#222833]/40 p-6 sm:p-8 shadow-2xl relative overflow-hidden transition-all duration-300">
            {/* Subtle background glow */}
            <div className="absolute top-0 end-0 -mt-10 -me-10 w-72 h-72 bg-[#D6A85F]/5 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-4 text-start">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="champagne" size="md" dot>
                  {t.milestone1Badge}
                </Badge>
                <Badge variant="neutral" size="md">
                  {t.darkThemeBadge}
                </Badge>
                <Badge variant="neutral" size="md">
                  {t.bilingualBadge}
                </Badge>
                <Badge variant="neutral" size="md">
                  {t.proxyBadge}
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#E5E9EF] leading-tight">
                {t.welcomeTitle}
              </h1>

              <p className="text-[#929BA8] text-sm sm:text-base max-w-3xl leading-relaxed">
                {t.welcomeSubtitle}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-[#AEB7C2]">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#D6A85F]" />
                  Metallic Night Palette (#090B10 / #171B23)
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#D6A85F]" />
                  Dark Cinematic Interface & Champagne Accents
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#D6A85F]" />
                  Zero Client-Side Token Storage
                </span>
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-3">
                {isAuthenticated && user ? (
                  <Link
                    href={
                      user.role.toLowerCase() === "admin"
                        ? "/admin"
                        : user.role.toLowerCase() === "coach"
                        ? "/coach"
                        : "/trainee"
                    }
                  >
                    <Button variant="primary" size="md">
                      Go to {user.role} Dashboard
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link href="/login">
                      <Button variant="primary" size="md">
                        {t.navLogin}
                      </Button>
                    </Link>
                    <Link href="/register">
                      <Button variant="outline" size="md">
                        {t.navRegister}
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Backend API Integration & Proxy Diagnostics Card */}
          <Card className="border-[#343B46] bg-[#171B23]">
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <CardTitle>
                  <Server className="w-5 h-5 text-[#D6A85F]" />
                  <span>{t.backendTitle}</span>
                </CardTitle>
                <div className="flex items-center gap-2">
                  {healthStatus.checked ? (
                    healthStatus.ok ? (
                      <Badge variant="success" dot size="md">
                        {t.statusOnline} ({healthStatus.status})
                      </Badge>
                    ) : (
                      <Badge variant="danger" dot size="md">
                        {t.statusOffline} ({healthStatus.status})
                      </Badge>
                    )
                  ) : (
                    <Badge variant="neutral" dot size="md">
                      {t.statusChecking}
                    </Badge>
                  )}
                </div>
              </div>
              <CardDescription>{t.backendSubtitle}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#090B10] border border-[#343B46] space-y-2 text-start">
                  <span className="text-xs font-semibold text-[#AEB7C2] uppercase tracking-wider block">
                    {t.endpointUrl}
                  </span>
                  <div className="font-mono text-sm text-[#D6A85F] break-all select-all">
                    {healthStatus.backendUrl || "https://localhost:7185"}
                  </div>
                  <p className="text-xs text-[#929BA8]">
                    Browser requests call <code className="text-[#E5E9EF]">/backend-api/*</code>, securely proxied to .NET.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#090B10] border border-[#343B46] space-y-2 text-start">
                  <span className="text-xs font-semibold text-[#AEB7C2] uppercase tracking-wider block">
                    Live Diagnostics
                  </span>
                  <div className="flex items-center gap-2 text-sm">
                    {healthStatus.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span className="text-[#E5E9EF] text-xs truncate">
                      {healthStatus.message}
                    </span>
                  </div>
                  {healthStatus.timestamp && (
                    <p className="text-[11px] text-[#929BA8] font-mono">
                      Timestamp: {new Date(healthStatus.timestamp).toLocaleTimeString()}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <span className="text-xs text-[#929BA8]">
                Route: <code className="text-[#AEB7C2]">/api/health</code> → proxy verification
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={checkApiHealth}
                isLoading={isCheckingApi}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                {t.checkApiButton}
              </Button>
            </CardFooter>
          </Card>

          {/* Reusable UI Components Section */}
          <div className="space-y-4">
            <div className="text-start">
              <h2 className="text-xl font-bold text-[#E5E9EF] flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#D6A85F]" />
                <span>{t.componentsTitle}</span>
              </h2>
              <p className="text-sm text-[#929BA8]">{t.componentsSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Interactive Buttons & Inputs Showcase */}
              <Card>
                <CardHeader>
                  <CardTitle>Buttons & Form Controls</CardTitle>
                  <CardDescription>
                    Metallic Night tones with subtle hover transitions and loading feedback.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button variant="primary" size="sm">
                      {t.sampleButtonPrimary}
                    </Button>
                    <Button variant="secondary" size="sm">
                      {t.sampleButtonSecondary}
                    </Button>
                    <Button variant="outline" size="sm">
                      {t.sampleButtonOutline}
                    </Button>
                    <Button variant="danger" size="sm">
                      {t.sampleButtonDanger}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={buttonLoading}
                      onClick={() => {
                        setButtonLoading(true);
                        setTimeout(() => setButtonLoading(false), 2000);
                      }}
                    >
                      {buttonLoading ? "Loading..." : "Test Spinner"}
                    </Button>
                  </div>

                  <div className="pt-2">
                    <Input
                      label={t.sampleInputLabel}
                      placeholder={t.sampleInputPlaceholder}
                      helperText={t.sampleInputHelper}
                      leftIcon={<Search className="w-4 h-4" />}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Badges, Modal & Status Showcase */}
              <Card>
                <CardHeader>
                  <CardTitle>Badges & Dialog Systems</CardTitle>
                  <CardDescription>
                    Accessible modal overlays with keyboard trapping and semantic badges.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="champagne" dot>
                      Champagne Accent
                    </Badge>
                    <Badge variant="success" dot>
                      {t.sampleBadgeSuccess}
                    </Badge>
                    <Badge variant="warning" dot>
                      {t.sampleBadgeWarning}
                    </Badge>
                    <Badge variant="danger" dot>
                      {t.sampleBadgeDanger}
                    </Badge>
                    <Badge variant="info" dot>
                      {t.sampleBadgeInfo}
                    </Badge>
                    <Badge variant="neutral">Neutral State</Badge>
                  </div>

                  <div className="pt-3">
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => setIsModalOpen(true)}
                      leftIcon={<Sparkles className="w-4 h-4 text-[#D6A85F]" />}
                    >
                      {t.openModalButton}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Architecture & Security Tabs */}
          <Card>
            <CardHeader>
              <CardTitle>Architecture & Security Standards</CardTitle>
              <CardDescription>
                Foundation principles guiding Milestone 1 and Milestone 2 authentication.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="overview">
                <TabsList>
                  <TabTrigger value="overview">{t.tabOverview}</TabTrigger>
                  <TabTrigger value="architecture">{t.tabArchitecture}</TabTrigger>
                  <TabTrigger value="security">{t.tabSecurity}</TabTrigger>
                </TabsList>

                <TabContent value="overview">
                  <div className="space-y-3 text-start">
                    <h4 className="text-sm font-semibold text-[#E5E9EF]">
                      {t.milestone1Badge}
                    </h4>
                    <p className="text-xs text-[#929BA8] leading-relaxed">
                      {t.milestone1Desc}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <div className="p-3 rounded-lg bg-[#090B10] border border-[#343B46]">
                        <span className="text-[11px] text-[#D6A85F] font-semibold block">
                          Metallic Night
                        </span>
                        <p className="text-xs text-[#929BA8] mt-0.5">
                          Dark cinematic surfaces with subtle champagne accent highlights.
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-[#090B10] border border-[#343B46]">
                        <span className="text-[11px] text-[#AEB7C2] font-semibold block">
                          Bilingual Architecture
                        </span>
                        <p className="text-xs text-[#929BA8] mt-0.5">
                          Instant LTR / RTL toggle with Arabic font hierarchy.
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-[#090B10] border border-[#343B46]">
                        <span className="text-[11px] text-emerald-400 font-semibold block">
                          Secure API Proxy
                        </span>
                        <p className="text-xs text-[#929BA8] mt-0.5">
                          Same-origin requests eliminate CORS and protect tokens.
                        </p>
                      </div>
                    </div>
                  </div>
                </TabContent>

                <TabContent value="architecture">
                  <div className="space-y-3 text-start">
                    <h4 className="text-sm font-semibold text-[#E5E9EF]">
                      {t.archTitle}
                    </h4>
                    <ul className="space-y-2 text-xs text-[#929BA8] list-disc list-inside">
                      <li>
                        <strong className="text-[#E5E9EF]">Backend:</strong>{" "}
                        {t.archBackendDesc}
                      </li>
                      <li>
                        <strong className="text-[#E5E9EF]">Frontend:</strong>{" "}
                        {t.archFrontendDesc}
                      </li>
                      <li>
                        <strong className="text-[#E5E9EF]">Proxy Gateway:</strong>{" "}
                        Routes <code className="text-[#D6A85F]">/backend-api/:path*</code> directly to backend{" "}
                        <code className="text-[#D6A85F]">/api/:path*</code>.
                      </li>
                    </ul>
                  </div>
                </TabContent>

                <TabContent value="security">
                  <div className="space-y-3 text-start">
                    <h4 className="text-sm font-semibold text-[#E5E9EF]">
                      {t.secTitle}
                    </h4>
                    <div className="space-y-2">
                      <div className="flex items-start gap-2 text-xs text-[#929BA8]">
                        <ShieldCheck className="w-4 h-4 text-[#D6A85F] shrink-0 mt-0.5" />
                        <span>{t.secRule1}</span>
                      </div>
                      <div className="flex items-start gap-2 text-xs text-[#929BA8]">
                        <ShieldCheck className="w-4 h-4 text-[#D6A85F] shrink-0 mt-0.5" />
                        <span>{t.secRule2}</span>
                      </div>
                      <div className="flex items-start gap-2 text-xs text-[#929BA8]">
                        <ShieldCheck className="w-4 h-4 text-[#D6A85F] shrink-0 mt-0.5" />
                        <span>{t.secRule3}</span>
                      </div>
                    </div>
                  </div>
                </TabContent>
              </Tabs>
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Modal Dialog Component Showcase */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={t.modalTitle}
        description={t.modalDescription}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsModalOpen(false)}
            >
              {t.modalCancel}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsModalOpen(false)}
            >
              {t.modalConfirm}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-[#929BA8] leading-relaxed">
            The foundation dialog supports full keyboard trapping, background scroll locking,
            responsive sizing, and proper text alignment when toggled between English and Arabic.
          </p>
          <div className="p-3 rounded-lg bg-[#090B10] border border-[#343B46] text-xs text-[#D6A85F] font-mono">
            Current Direction: {direction.toUpperCase()} | Locale: {direction === "rtl" ? "Arabic (العربية)" : "English (LTR)"}
          </div>
        </div>
      </Modal>

      {/* Footer */}
      <footer className="border-t border-[#343B46] bg-[#090B10] py-6 px-4 text-center text-xs text-[#929BA8]">
        <p>© 2026 {t.appName}. {t.footerRights}</p>
      </footer>
    </div>
  );
}
