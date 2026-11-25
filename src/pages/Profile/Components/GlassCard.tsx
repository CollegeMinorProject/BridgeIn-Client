import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface GlassCardProps {
  children: ReactNode;
  className?: string;
  /** Adds the standard frosted-card hover treatment. */
  hover?: boolean;
  /** Ambient blurred accent rendered behind the card. */
  glow?: "violet" | "cyan";
  id?: string;
  busy?: boolean;
}

/** Reusable frosted-glass panel used by every section of the profile page. */
export default function GlassCard({
  children,
  className,
  hover = false,
  glow,
  id,
  busy = false,
}: GlassCardProps) {
  return (
    <div id={id} className="relative isolate animate-in fade-in-0 duration-500">
      {glow && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-6 -z-10 rounded-full blur-3xl",
            glow === "violet" ? "bg-violet-500/20" : "bg-cyan-500/20",
          )}
        />
      )}
      <div
        aria-busy={busy}
        className={cn(
          "rounded-xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl transition-all duration-300",
          hover && "hover:border-white/20 hover:bg-white/[0.08]",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
