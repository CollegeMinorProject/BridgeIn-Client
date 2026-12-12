import { Check, LoaderCircle } from "lucide-react";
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
      "flex min-w-0 items-start gap-3 px-3 py-3 sm:items-center sm:px-5 sm:py-4",
      unread && "bg-secondary/25",
    )}>
      <span aria-hidden="true" className={cn(
        "grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4",
        unread && "bg-secondary text-secondary-foreground",
      )}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-5 wrap-anywhere">{children}</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
          <time dateTime={createdAt} className="text-muted-foreground">{timestamp.format(new Date(createdAt))}</time>
          {unread && <span className="font-medium text-primary">Unread</span>}
        </div>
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
          className="size-11 touch-manipulation rounded-lg text-primary transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
        >
          {busy ? <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" /> : <Check aria-hidden="true" />}
        </Button>
      )}
    </li>
  );
}
