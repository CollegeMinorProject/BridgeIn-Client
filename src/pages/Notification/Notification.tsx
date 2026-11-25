import { Bell, Briefcase, CalendarDays, Heart, MessageCircle, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NotificationItem } from "@/components/ui/notification";
import { useNotification, type NotificationEntry } from "@/hooks/useNotificationHook";
import { useNotificationStore } from "@/store/NotificationStore";

const details = {
  like: { icon: Heart, action: "liked your post.", fallback: "Someone" },
  comment: { icon: MessageCircle, action: "commented on your post.", fallback: "Someone" },
  follow: { icon: UserPlus, action: "followed you.", fallback: "Someone" },
  job_status: { icon: Briefcase, action: "updated your job application.", fallback: "A recruiter" },
  interview_invite: { icon: CalendarDays, action: "invited you to an interview.", fallback: "A recruiter" },
  direct_message: { icon: MessageCircle, action: "sent you a message.", fallback: "Someone" },
} satisfies Record<NotificationEntry["type"], { icon: typeof Bell; action: string; fallback: string }>;

export default function Notification() {
  const unread = useNotificationStore(state => state.Notification);
  const { items, nextCursor, loading, readingId, error, load, markRead } = useNotification();

  return (
    <section aria-labelledby="notifications-title" className="mx-auto max-w-2xl px-4 py-5 font-sans text-zinc-100 sm:py-8">
      <div className="rounded-xl border border-white/10 bg-white/5 shadow-2xl shadow-black/40">
        <header className="flex items-center gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-violet-400/25 bg-violet-500/15 text-violet-200">
            <Bell aria-hidden="true" className="size-5" />
          </span>
          <h1 id="notifications-title" className="text-lg font-semibold sm:text-xl">Notifications</h1>
          {unread > 0 && <Badge className="ml-auto rounded-full bg-violet-500/20 text-violet-200">{unread} unread</Badge>}
        </header>

        <div className="p-2 sm:p-3">
          {error && (
            <div role="alert" className="m-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              <span>{error}</span>
              {items === null && (
                <Button type="button" variant="ghost" onClick={() => void load()} className="rounded-lg text-red-100 hover:bg-red-500/15 hover:text-red-100">
                  Try again
                </Button>
              )}
            </div>
          )}
          {items === null && loading && (
            <div role="status" className="space-y-2 p-2">
              <span className="sr-only">Loading notifications</span>
              {[0, 1, 2].map(row => <div key={row} className="h-12 rounded-lg bg-white/5 motion-safe:animate-pulse" />)}
            </div>
          )}
          {items?.length === 0 && (
            <p className="px-3 py-10 text-center text-sm text-zinc-400">You don’t have any notifications yet.</p>
          )}
          {!!items?.length && (
            <ul className="space-y-1.5">
              {items.map(item => {
                const { icon: Icon, action, fallback } = details[item.type];
                return (
                  <NotificationItem key={item.id} icon={<Icon />} createdAt={item.createdAt} unread={!item.isRead}
                    busy={readingId === item.id} disabled={loading || readingId !== null} onRead={() => void markRead(item.id)}>
                    <span className="font-semibold">{item.senderName || fallback}</span> {action}
                  </NotificationItem>
                );
              })}
            </ul>
          )}
          {nextCursor && (
            <div className="mt-3 flex justify-center border-t border-white/10 pt-3">
              <Button type="button" variant="ghost" onClick={() => void load(nextCursor)} disabled={loading || readingId !== null}
                className="rounded-lg text-violet-200 hover:bg-violet-500/15 hover:text-violet-100 focus-visible:ring-violet-400">
                {loading ? "Loading…" : "Load older notifications"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
