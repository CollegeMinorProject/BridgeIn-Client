import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  busy?: boolean;
}

export default function GlassCard({ children, className, busy }: GlassCardProps) {
  return (
    <div aria-busy={busy} className={cn("min-w-0 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5", className)}>
      {children}
    </div>
  );
}
