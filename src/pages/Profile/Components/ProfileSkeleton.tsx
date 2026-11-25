import { useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RotateCw } from "lucide-react";
import GlassCard from "./GlassCard";

const bar = "animate-pulse rounded-lg bg-white/10";

export function ProfileHeaderSkeleton() {
  return (
    <GlassCard glow="violet" busy>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="mx-auto size-24 animate-pulse rounded-full bg-white/10 sm:mx-0 sm:size-28" />
        <div className="min-w-0 flex-1 space-y-4">
          <div className={`${bar} h-9 w-2/3 max-w-xs`} />
          <div className={`${bar} h-5 w-24`} />
          <div className="space-y-2">
            <div className={`${bar} h-4 w-full max-w-lg`} />
            <div className={`${bar} h-4 w-3/4 max-w-md`} />
          </div>
          <div className="flex gap-6">
            <div className={`${bar} h-10 w-16`} />
            <div className={`${bar} h-10 w-16`} />
            <div className={`${bar} h-10 w-16`} />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

export function ProfilePostsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2" aria-busy="true">
      {[0, 1, 2, 3].map((item) => (
        <GlassCard key={item} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="size-10 animate-pulse rounded-full bg-white/10" />
            <div className="flex-1 space-y-2">
              <div className={`${bar} h-4 w-32`} />
              <div className={`${bar} h-3 w-20`} />
            </div>
          </div>
          <div className="space-y-2">
            <div className={`${bar} h-4 w-full`} />
            <div className={`${bar} h-4 w-4/5`} />
          </div>
          <div className={`${bar} h-40 w-full`} />
        </GlassCard>
      ))}
    </div>
  );
}

interface ProfileErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ProfileErrorState({ message, onRetry }: ProfileErrorStateProps) {
  useEffect(() => {
    toast.error(message);
  }, [message]);

  const handleRetry = () => {
    toast.info("Retrying request…");
    onRetry();
  };

  return (
    <GlassCard className="flex min-h-60 flex-col items-center justify-center gap-4 text-center">
      <span className="flex size-12 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10">
        <AlertTriangle className="size-5 text-red-400" aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <h3 className="text-xl font-semibold text-zinc-100">Something went wrong</h3>
        <p className="max-w-md text-sm text-zinc-400">{message}</p>
      </div>
      <Button
        type="button"
        onClick={handleRetry}
        className="h-10 rounded-lg bg-violet-600 px-4 text-sm font-medium text-white hover:bg-violet-500"
      >
        <RotateCw className="size-4" aria-hidden="true" />
        Retry
      </Button>
    </GlassCard>
  );
}

export default function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <ProfileHeaderSkeleton />
      <ProfilePostsSkeleton />
    </div>
  );
}
