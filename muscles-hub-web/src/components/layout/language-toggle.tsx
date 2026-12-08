"use client";

import React from "react";
import { Globe } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { Button } from "@/components/ui/button";

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { language, toggleLanguage } = useLanguage();

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={toggleLanguage}
      className={`border-[#343B46] bg-[#171B23] hover:bg-[#222833] text-[#E5E9EF] ${className}`}
      leftIcon={<Globe className="w-4 h-4 text-[#D6A85F]" />}
      aria-label="Switch Language"
    >
      <span className="font-semibold text-xs tracking-wider">
        {language === "en" ? "العربية" : "English"}
      </span>
    </Button>
  );
}
