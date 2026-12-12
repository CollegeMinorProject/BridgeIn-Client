import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export default function ThemeToggle({ sidebar = false }: { sidebar?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const dark = resolvedTheme === "dark";
  const nextTheme = dark ? "light" : "dark";
  const label = `Switch to ${nextTheme} mode`;
  const Icon = dark ? Sun : Moon;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            aria-label={label}
            className={cn(
              "h-11 touch-manipulation gap-2 rounded-lg px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
              sidebar && "h-12 w-full flex-col gap-1.5 px-0.5 text-sidebar-foreground lg:h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3",
            )}
            onClick={() => setTheme(nextTheme)}
          />
        }
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={nextTheme}
            aria-hidden="true"
            initial={reducedMotion ? false : { opacity: 0.5, rotate: dark ? -24 : 24 }}
            animate={{ opacity: 1, rotate: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <Icon data-icon="inline-start" className={sidebar ? "size-5 lg:size-[18px]" : undefined} strokeWidth={1.75} />
          </motion.span>
        </AnimatePresence>
        <span className={cn(sidebar && "text-[10px] leading-none lg:text-sm")}>
          {dark ? "Light" : "Dark"}
          <span className={cn(sidebar && "hidden lg:inline")}> mode</span>
        </span>
      </TooltipTrigger>
      <TooltipContent className="motion-reduce:animate-none">{label}</TooltipContent>
    </Tooltip>
  );
}
