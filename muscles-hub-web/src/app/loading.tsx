import { Spinner } from "@/components/ui/spinner";

export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#090B10] text-[#E5E9EF]">
      <div className="p-5 rounded-2xl bg-[#171B23] border border-[#343B46] shadow-2xl flex flex-col items-center gap-4 text-center max-w-sm">
        <Spinner size="lg" className="text-[#D6A85F]" />
        <div>
          <h2 className="text-base font-bold text-[#E5E9EF]">Muscles Hub</h2>
          <p className="text-xs text-[#929BA8] mt-1">
            Loading cinematic interface...
          </p>
        </div>
      </div>
    </div>
  );
}
