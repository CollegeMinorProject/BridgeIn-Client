import { Bell, Briefcase, CalendarDays, Heart, MessageCircle, UserPlus } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NotificationItem } from "@/components/ui/notification";
import { useNotification, type NotificationEntry } from "@/hooks/useNotificationHook";
import { useNotificationStore } from "@/store/NotificationStore";
import { Link } from "react-router-dom";

const details = {
  like: { icon: Heart, action: "liked your post.", fallback: "Someone" },
  comment: { icon: MessageCircle, action: "commented on your post.", fallback: "Someone" },
  follow: { icon: UserPlus, action: "followed you.", fallback: "Someone" },
  job_status: { icon: Briefcase, action: "updated your job application.", fallback: "A recruiter" },
  interview_invite: { icon: CalendarDays, action: "invited you to an interview.", fallback: "A recruiter" },
  direct_message: { icon: MessageCircle, action: "sent you a message.", fallback: "Someone" },
} satisfies Record<NotificationEntry["type"], { icon: typeof Bell; action: string; fallback: string }>;

function destination(item: NotificationEntry) {
  if (!item.reference_id) return;
  const id = encodeURIComponent(item.reference_id);
  if (item.reference_type === "Post") return `/Post/${id}${item.type === "comment" ? "?comments=1" : ""}`;
  if (item.reference_type === "JobApplication") return `/my-applications?application=${id}`;
}

export default function Notification() {
  const reducedMotion = useReducedMotion();
  const unread = useNotificationStore(state => state.Notification);
  const { items, nextCursor, loading, readingId, error, load, markRead } = useNotification();

  return (
    <section aria-labelledby="notifications-title" className="mx-auto max-w-3xl px-4 py-6 font-sans text-foreground sm:px-6 sm:py-9 lg:px-8">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 id="notifications-title" className="text-2xl font-semibold tracking-tight sm:text-[28px]">Notifications</h1>
        <div role="status" className="shrink-0">
          {unread > 0 ? <Badge variant="secondary" className="h-6 rounded-full tabular-nums">{unread} unread</Badge> : <span className="sr-only">No unread notifications</span>}
        </div>
      </header>

      <div className="overflow-clip rounded-xl border border-border bg-card text-card-foreground">
        {error && (
          <div role="alert" className="bridgein-theme m-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-error px-4 py-3 text-sm text-error-foreground sm:m-4">
            <span className="wrap-anywhere">{error}</span>
            {items === null && (
              <Button type="button" variant="outline" onClick={() => void load()} className="min-h-11 touch-manipulation rounded-lg">
                Try again
              </Button>
            )}
          </div>
        )}
        {items === null && loading && (
          <div role="status" className="divide-y divide-border">
            <span className="sr-only">Loading notifications…</span>
            {[0, 1, 2].map(row => (
              <div key={row} aria-hidden="true" className="flex items-center gap-3 px-3 py-4 motion-safe:animate-pulse sm:px-5">
                <div className="size-10 shrink-0 rounded-lg bg-muted" />
                <div className="grid flex-1 gap-2">
                  <div className="h-3 w-3/5 max-w-64 rounded bg-muted" />
                  <div className="h-2.5 w-24 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        )}
        {items?.length === 0 && (
          <div className="grid justify-items-center gap-3 px-5 py-12 text-center sm:py-16">
            <span className="grid size-11 place-items-center rounded-lg bg-secondary text-secondary-foreground">
              <Bell aria-hidden="true" className="size-5" />
            </span>
            <p className="text-sm text-muted-foreground">You don’t have any notifications yet.</p>
          </div>
        )}
        {!!items?.length && (
          <motion.ul initial={reducedMotion ? false : { opacity: 0.85 }} animate={{ opacity: 1 }} className="divide-y divide-border">
            {items.map(item => {
              const { icon: Icon, action, fallback } = details[item.type];
              const link = destination(item);
              const message = <><span className="font-semibold">{item.senderName || fallback}</span> {action}</>;
              return (
                <NotificationItem key={item.id} icon={<Icon />} createdAt={item.createdAt} unread={!item.isRead}
                  busy={readingId === item.id} disabled={loading || readingId !== null} onRead={() => void markRead(item.id)}>
                  {link ? <Link to={link} className="rounded-sm underline decoration-muted-foreground underline-offset-4 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{message}</Link> : message}
                </NotificationItem>
              );
            })}
          </motion.ul>
        )}
        {nextCursor && (
          <div className="flex justify-center border-t border-border p-3">
            <Button type="button" variant="ghost" onClick={() => void load(nextCursor)} disabled={loading || readingId !== null}
              className="min-h-11 touch-manipulation rounded-lg px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
              {loading ? "Loading…" : "Load older notifications"}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
