import { ScrollArea } from "@base-ui/react/scroll-area";
import { MessageCircle } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAuthTokenStore } from "@/store/AuthStore";
import { useNotificationStore } from "@/store/NotificationStore";
import { useSocketStore } from "@/store/SocketStore";
import Conversation from "../Conversation/Conversation";
import ChatAvatar from "./ChatAvatar";
import NewChat from "./NewChat";
import { chatRequest, upsertThread, type MessageEvent, type Participant, type Thread } from "./chatApi";

const chatPath = (id: string) => `/Chats/${id}`;

export default function Chat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const socket = useSocketStore(state => state.socket);
  const connected = useSocketStore(state => state.connected);
  const userId = useAuthTokenStore(state => state.user?._id);
  const setUnread = useNotificationStore(state => state.changeChatNotification);
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState<Participant | null>(null);
  const [error, setError] = useState("");
  const [previews, setPreviews] = useState<Record<string, Pick<Thread, "lastMessage" | "updatedAt">>>({});
  const selection = useRef({ id, draft });
  const mounted = useRef(false);
  useLayoutEffect(() => { selection.current = { id, draft }; }, [id, draft]);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const unread = threads?.filter(thread => thread.unreadCount > 0).length;
  const thread = threads?.find(item => item.id === id);
  const participant = id ? thread?.participant : draft;
  const visibleThreads = threads?.map(item => {
    const pending = previews[item.id];
    return pending && pending.updatedAt > item.updatedAt ? { ...item, ...pending } : item;
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  useEffect(() => {
    if (!socket || !connected || !userId) return;
    let cancelled = false;
    const changes = new Map<string, Thread>();
    const presence = new Map<string, boolean>();
    const read = new Set<string>();

    function handleMessage({ conversation, online }: MessageEvent) {
      const active = conversation.id === selection.current.id;
      if (!active) read.delete(conversation.id);
      const updated = active ? { ...conversation, unreadCount: 0 } : conversation;
      changes.set(conversation.id, updated);
      setThreads(current => upsertThread(current ?? [], updated));
      if (online !== undefined) updatePresence(conversation.participant.id, online);
    }

    function markLocalRead(conversationId: string) {
      read.add(conversationId);
      setThreads(current => current?.map(item => item.id === conversationId ? { ...item, unreadCount: 0 } : item) ?? null);
    }

    function updatePresence(userId: string, online: boolean) {
      presence.set(userId, online);
      setOnlineIds(current => {
        const next = new Set(current);
        if (online) next.add(userId);
        else next.delete(userId);
        return next;
      });
    }

    const onRead = ({ conversationId }: { conversationId: string }) => markLocalRead(conversationId);
    const onOnline = ({ userId }: { userId: string }) => updatePresence(userId, true);
    const onOffline = ({ userId }: { userId: string }) => updatePresence(userId, false);
    socket.on("receive_message", handleMessage);
    socket.on("conversation_read", onRead);
    socket.on("user_online", onOnline);
    socket.on("user_offline", onOffline);

    void chatRequest<{ conversations: Thread[]; onlineIds: string[] }>(socket, "get_conversations")
      .then(data => {
        if (cancelled) return;
        const merged = [...changes.values()].reduce(upsertThread, data.conversations);
        setThreads(merged.map(item => read.has(item.id) || item.id === selection.current.id ? { ...item, unreadCount: 0 } : item));
        const online = new Set(data.onlineIds);
        presence.forEach((active, user) => { if (active) online.add(user); else online.delete(user); });
        setOnlineIds(online);
        setError("");
      })
      .catch(failure => { if (!cancelled) setError(failure.message); });

    return () => {
      cancelled = true;
      socket.off("receive_message", handleMessage);
      socket.off("conversation_read", onRead);
      socket.off("user_online", onOnline);
      socket.off("user_offline", onOffline);
    };
  }, [connected, socket, userId]);

  useEffect(() => {
    if (unread !== undefined) setUnread(unread);
  }, [unread, setUnread]);

  function selectParticipant(selected: Participant) {
    const existing = threads?.find(item => item.participant.id === selected.id);
    if (existing) {
      setDraft(null);
      navigate(chatPath(existing.id));
      return;
    }
    setDraft(selected);
    navigate("/Chats");
  }

  function recordMessage({ conversation, online }: MessageEvent) {
    const updated = conversation.id === selection.current.id
      ? { ...conversation, unreadCount: 0 }
      : conversation;
    setThreads(current => upsertThread(current ?? [], updated));
    if (online) setOnlineIds(current => new Set(current).add(conversation.participant.id));
    if (mounted.current && !selection.current.id && selection.current.draft?.id === conversation.participant.id) {
      setDraft(null);
      navigate(chatPath(conversation.id), { replace: true });
    }
  }

  function setPreview(conversationId: string, preview: Pick<Thread, "lastMessage" | "updatedAt"> | null) {
    setPreviews(current => {
      const next = { ...current };
      if (preview) next[conversationId] = preview;
      else delete next[conversationId];
      return next;
    });
  }

  function markLocalRead(conversationId: string) {
    setThreads(current => current?.map(item => item.id === conversationId && item.unreadCount
      ? { ...item, unreadCount: 0 }
      : item) ?? null);
  }

  return (
    <div className="mx-auto grid h-[calc(100dvh-4.5rem-env(safe-area-inset-bottom))] min-w-0 grid-cols-1 max-w-6xl gap-3 p-3 font-sans text-card-foreground md:grid-cols-[minmax(14rem,19rem)_minmax(0,1fr)] lg:h-dvh lg:gap-4 lg:p-4">
      <section aria-label="Conversations" className={cn("min-h-0 min-w-0 flex-col rounded-xl border border-border bg-card", participant ? "hidden md:flex" : "flex")}>
        <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">Messages</h1>
            {!!unread && <Badge aria-label={`${unread} unread conversations`} variant="secondary" className="rounded-full">{unread > 99 ? "99+" : unread}</Badge>}
          </div>
          <NewChat socket={socket} onSelect={selectParticipant} />
        </header>
        <ScrollArea.Root className="min-h-0 flex-1 overflow-hidden">
          <ScrollArea.Viewport className="h-full p-2">
          {!connected && <p role="status" className="px-2 pt-2 pb-3 text-sm text-muted-foreground">Connecting to chat…</p>}
          {error && <p role="alert" className="p-2 text-sm bridgein-theme text-error-foreground">{error}</p>}
          {!threads && !error && <div aria-hidden="true" className="space-y-2">{[0, 1, 2].map(index => <div key={index} className="h-16 motion-safe:animate-pulse rounded-lg bg-muted" />)}</div>}
          {threads?.length === 0 && <p className="p-2 text-sm text-muted-foreground">No conversations yet.</p>}
          {visibleThreads?.map(item => (
            <Link
              key={item.id} to={chatPath(item.id)} onClick={() => setDraft(null)}
              aria-current={id === item.id ? "page" : undefined}
              className={cn("mb-1 flex items-center gap-3 rounded-lg border border-transparent p-2 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring", id === item.id && "border-ring bg-accent text-accent-foreground")}
            >
              <ChatAvatar participant={item.participant} online={onlineIds.has(item.participant.id)} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="truncate text-sm font-semibold">{item.participant.name}</span>
                  <time dateTime={item.updatedAt} className="shrink-0 text-xs text-muted-foreground">{new Date(item.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time>
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className={cn("truncate text-xs text-muted-foreground", item.unreadCount > 0 && "text-foreground")}>{item.lastMessage || "No messages yet"}</span>
                  {item.unreadCount > 0 && <Badge aria-label={`${item.unreadCount} unread messages`} variant="secondary" className="rounded-full">{item.unreadCount > 99 ? "99+" : item.unreadCount}</Badge>}
                </div>
              </div>
            </Link>
          ))}
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar className="my-1 mr-0.5 flex w-1.5 rounded-full opacity-0 transition-opacity data-hovering:opacity-100 data-scrolling:opacity-100">
            <ScrollArea.Thumb className="w-full rounded-full bg-muted-foreground/40" />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>
      </section>

      {participant && userId ? (
        <Conversation key={id ?? participant.id} conversationId={id} participant={participant} online={onlineIds.has(participant.id)}
          socket={socket} connected={connected} userId={userId} onMessage={recordMessage} onRead={markLocalRead} onPreview={setPreview}
          onBack={() => { setDraft(null); navigate("/Chats"); }} />
      ) : (
        <section className="hidden min-h-0 place-content-center justify-items-center gap-3 rounded-xl border border-border bg-card p-4 text-center md:grid">
          <span className="grid size-12 place-items-center rounded-xl border border-border bg-secondary text-secondary-foreground"><MessageCircle aria-hidden="true" className="size-5" /></span>
          <p className="text-sm text-muted-foreground">{id && threads ? "Conversation unavailable." : "Choose a conversation or start a new chat."}</p>
        </section>
      )}
    </div>
  );
}
