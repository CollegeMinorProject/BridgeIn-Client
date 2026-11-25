import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const timestamp = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function NotificationItem({ icon, children, createdAt, unread, busy, disabled, onRead }: {
  icon: ReactNode;
  children: ReactNode;
  createdAt: string;
  unread: boolean;
  busy?: boolean;
  disabled?: boolean;
  onRead: () => void;
}) {
  return (
    <li className={cn(
      "flex items-start gap-3 rounded-lg border border-transparent px-3 py-3 sm:items-center sm:px-4",
      unread && "border-violet-400/20 bg-violet-500/10",
    )}>
      <span aria-hidden="true" className={cn(
        "grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5 text-zinc-400 [&_svg]:size-4",
        unread && "border-violet-400/25 bg-violet-500/15 text-violet-200",
      )}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-5 break-words text-zinc-100">{children}</p>
        <time dateTime={createdAt} className="mt-1 block text-xs text-zinc-400">{timestamp.format(new Date(createdAt))}</time>
      </div>
      {unread && (
        <Button
          type="button"
          size="icon"
          variant="ghost"
          title="Mark as read"
          aria-label="Mark notification as read"
          aria-busy={busy}
          disabled={disabled || busy}
          onClick={onRead}
          className="rounded-lg text-violet-200 hover:bg-violet-500/15 hover:text-violet-100 focus-visible:ring-violet-400"
        >
          <Check aria-hidden="true" />
        </Button>
      )}
    </li>
  );
}
