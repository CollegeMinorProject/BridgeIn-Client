import { ArrowLeft, Send } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import type { Socket } from "socket.io-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import ChatAvatar from "../Chat/ChatAvatar";
import { chatRequest, mergeMessages, type Message, type MessageBatch, type MessageEvent, type Participant, type Thread } from "../Chat/chatApi";

type Props = {
  conversationId?: string;
  participant: Participant;
  online: boolean;
  socket: Socket | null;
  connected: boolean;
  userId: string;
  onMessage: (event: MessageEvent) => void;
  onRead: (conversationId: string) => void;
  onPreview: (conversationId: string, preview: Pick<Thread, "lastMessage" | "updatedAt"> | null) => void;
  onBack: () => void;
};

export default function Conversation({ conversationId, participant, online, socket, connected, userId, onMessage, onRead, onPreview, onBack }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const feed = useRef<HTMLDivElement>(null);
  const paging = useRef(false);
  const scroll = useRef<{ height: number; top: number } | "bottom" | null>(null);
  const callbacks = useRef({ onRead });
  useLayoutEffect(() => { callbacks.current = { onRead }; }, [onRead]);

  useEffect(() => {
    if (!conversationId || !connected || !socket) return;
    let cancelled = false;

    function markRead() {
      if (!conversationId) return;
      callbacks.current.onRead(conversationId);
      void chatRequest(socket, "mark_read", { conversationId })
        .catch(failure => { if (!cancelled) setError(failure.message); });
    }

    function receive({ message }: MessageEvent) {
      if (message.conversationId !== conversationId) return;
      const element = feed.current;
      if (element && element.scrollHeight - element.clientHeight - element.scrollTop < 80) scroll.current = "bottom";
      setMessages(current => mergeMessages(current, [message]));
      if (message.senderId !== userId) markRead();
    }

    socket.on("receive_message", receive);
    void chatRequest<MessageBatch>(socket, "fetch_messages", { conversationId, limit: 25 })
      .then(batch => {
        if (cancelled) return;
        scroll.current = "bottom";
        setMessages(current => mergeMessages(current, batch.messages));
        setHasMore(batch.hasMore);
        setInitialLoaded(true);
        setError("");
      })
      .catch(failure => {
        if (!cancelled) {
          setInitialLoaded(true);
          setError(failure.message);
        }
      });
    markRead();

    return () => {
      cancelled = true;
      socket.off("receive_message", receive);
    };
  }, [connected, conversationId, socket, userId]);

  useLayoutEffect(() => {
    const element = feed.current;
    const target = scroll.current;
    if (!element || !target) return;
    element.scrollTop = target === "bottom" ? element.scrollHeight : target.top + element.scrollHeight - target.height;
    scroll.current = null;
  }, [messages]);

  async function loadOlder() {
    const oldest = messages[0];
    if (!conversationId || !oldest || !hasMore || paging.current || !connected) return;
    paging.current = true;
    setLoadingOlder(true);
    try {
      const batch = await chatRequest<MessageBatch>(socket, "fetch_messages", { conversationId, beforeMessageId: oldest._id, limit: 25 });
      const element = feed.current;
      if (element) scroll.current = { height: element.scrollHeight, top: element.scrollTop };
      setMessages(current => mergeMessages(current, batch.messages));
      setHasMore(batch.hasMore);
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not load older messages.");
    } finally {
      paging.current = false;
      setLoadingOlder(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending || !connected) return;
    const temporaryId = crypto.randomUUID();
    const pending: Message = { _id: temporaryId, conversationId: conversationId ?? "", senderId: userId, text, createdAt: new Date().toISOString(), pending: true };
    setSending(true);
    setDraft("");
    setError("");
    scroll.current = "bottom";
    setMessages(current => [...current, pending]);
    if (conversationId) onPreview(conversationId, { lastMessage: text, updatedAt: pending.createdAt });
    try {
      const result = conversationId
        ? await chatRequest<MessageEvent>(socket, "send_message", { conversationId, receiverId: participant.id, content: text })
        : await chatRequest<MessageEvent>(socket, "create_conversation", { receiverId: participant.id, initialMessage: text });
      scroll.current = "bottom";
      setMessages(current => mergeMessages(current.filter(message => message._id !== temporaryId), [result.message]));
      onMessage(result);
    } catch (failure) {
      setMessages(current => current.filter(message => message._id !== temporaryId));
      setDraft(current => current || text);
      setError(failure instanceof Error ? failure.message : "Could not send the message.");
    } finally {
      if (conversationId) onPreview(conversationId, null);
      setSending(false);
    }
  }

  const busy = Boolean(conversationId && !initialLoaded);

  return (
    <section aria-label={`Chat with ${participant.name}`} className="flex min-h-0 min-w-0 flex-col rounded-xl border border-white/10 bg-white/5">
      <header className="flex items-center gap-3 border-b border-white/10 px-3 py-3 sm:px-4">
        <Button onClick={onBack} aria-label="Back to conversations" size="icon" variant="ghost" className="rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white md:hidden"><ArrowLeft aria-hidden="true" /></Button>
        <ChatAvatar participant={participant} online={online} />
        <h2 className="truncate font-semibold">{participant.name}</h2>
      </header>
      <div ref={feed} onScroll={event => { if (event.currentTarget.scrollTop <= 50) void loadOlder(); }} className="min-h-0 flex-1 overflow-y-auto p-3 [overflow-anchor:none] sm:p-4">
        {(loadingOlder || busy) && <div role="status" className="mb-3 h-8 w-40 animate-pulse rounded-lg bg-white/8"><span className="sr-only">Loading messages</span></div>}
        {hasMore && !loadingOlder && <button type="button" onClick={loadOlder} disabled={!connected} className="mx-auto mb-3 block rounded-lg px-2 py-1 text-xs font-medium text-violet-300 hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-violet-400">Load older messages</button>}
        {!busy && !messages.length && !error && <p className="p-3 text-center text-sm text-zinc-400">Send a message to start the conversation.</p>}
        <ol aria-label="Messages" className="space-y-3">
          {messages.map(message => {
            const sent = message.senderId === userId;
            return (
              <li key={message._id} className={cn("flex", sent && "justify-end")}>
                <div className={cn("max-w-[85%] rounded-xl border px-3 py-2 text-sm break-words text-zinc-100 sm:max-w-[75%]", sent ? "rounded-br-sm border-violet-400/25 bg-violet-500/20" : "rounded-bl-sm border-white/10 bg-[#12121A]", message.pending && "opacity-60")}>
                  {message.text && <p className="whitespace-pre-wrap">{message.text}</p>}
                  {message.image && /^https?:\/\//i.test(message.image) && <a href={message.image} target="_blank" rel="noreferrer" className="text-violet-200 underline">Open attachment</a>}
                  <time dateTime={message.createdAt} className="mt-1 block text-right text-[11px] text-zinc-400">{message.pending ? "Sending…" : new Date(message.createdAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</time>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      {error && <p role="alert" className="px-4 py-2 text-sm text-red-300">{error}</p>}
      <form onSubmit={send} className="flex items-center gap-2 border-t border-white/10 p-3 sm:p-4">
        <Input aria-label="Message" placeholder="Write a message…" value={draft} maxLength={4000} onChange={event => setDraft(event.target.value)} className="h-10 rounded-lg border-white/10 bg-white/5 text-base text-zinc-100 focus-visible:ring-violet-400" />
        <Button type="submit" aria-label="Send message" disabled={!connected || sending || !draft.trim()} className="h-10 rounded-lg bg-violet-600 px-3 text-white hover:bg-violet-500 focus-visible:ring-violet-400">
          <Send aria-hidden="true" /><span className="hidden sm:inline">Send</span>
        </Button>
      </form>
    </section>
  );
}
