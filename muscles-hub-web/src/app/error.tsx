"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Muscles Hub Web Error Boundary:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#090B10] text-[#E5E9EF]">
      <div className="p-8 rounded-2xl bg-[#171B23] border border-red-500/30 shadow-2xl flex flex-col items-center gap-4 text-center max-w-md">
        <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#E5E9EF]">Something Went Wrong</h2>
          <p className="text-xs text-[#929BA8] mt-1 leading-relaxed">
            {error.message || "An unexpected error occurred while rendering this interface component."}
          </p>
        </div>
        <Button
          onClick={() => reset()}
          variant="secondary"
          size="md"
          leftIcon={<RotateCcw className="w-4 h-4 text-[#D6A85F]" />}
        >
          Try Again
        </Button>
      </div>
    </div>
  );
}
