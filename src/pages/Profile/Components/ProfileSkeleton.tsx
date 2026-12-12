import { useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RotateCw } from "lucide-react";
import GlassCard from "./GlassCard";

const bar = "motion-safe:animate-pulse rounded-lg bg-muted";

export function ProfileHeaderSkeleton() {
  return (
    <GlassCard busy>
      <span role="status" className="sr-only">Loading profile…</span>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="mx-auto size-24 motion-safe:animate-pulse rounded-full bg-muted sm:mx-0 sm:size-28" />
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
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" aria-busy="true">
      <span role="status" className="sr-only">Loading posts…</span>
      {[0, 1].map((item) => (
        <GlassCard key={item} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="size-10 motion-safe:animate-pulse rounded-full bg-muted" />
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
      <span className="flex size-12 items-center justify-center rounded-full border border-destructive/40 bg-destructive/10">
        <AlertTriangle className="size-5 text-destructive" aria-hidden="true" />
      </span>
      <div className="space-y-1" role="alert">
        <h3 className="text-xl font-semibold text-foreground">Something went wrong</h3>
        <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      </div>
      <Button
        type="button"
        onClick={handleRetry}
        className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/85"
      >
        <RotateCw className="size-4" aria-hidden="true" />
        Retry
      </Button>
    </GlassCard>
  );
}
