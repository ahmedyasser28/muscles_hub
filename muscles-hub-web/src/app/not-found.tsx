import Link from "next/link";
import { HelpCircle, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#090B10] text-[#E5E9EF]">
      <div className="p-8 rounded-2xl bg-[#171B23] border border-[#343B46] shadow-2xl flex flex-col items-center gap-5 text-center max-w-md">
        <div className="w-14 h-14 rounded-2xl bg-[#222833] border border-[#343B46] flex items-center justify-center text-[#D6A85F]">
          <HelpCircle className="w-7 h-7" />
        </div>
        <div>
          <span className="text-4xl font-extrabold text-[#E5E9EF] tracking-tight">404</span>
          <h2 className="text-lg font-bold text-[#E5E9EF] mt-2">Page Not Found</h2>
          <p className="text-xs text-[#929BA8] mt-1 leading-relaxed">
            The page or route you requested does not exist or has been moved.
          </p>
        </div>
        <Link href="/">
          <Button
            variant="primary"
            size="md"
            leftIcon={<Home className="w-4 h-4" />}
          >
            Return to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
