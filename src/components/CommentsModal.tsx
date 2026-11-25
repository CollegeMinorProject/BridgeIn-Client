import { Dialog } from "@base-ui/react/dialog";
import { LoaderCircle, Send, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import axiosCall from "@/lib/axiosCall";
import type { ApiEnvelope } from "@/pages/Profile/types";
import { errorMessage, formatRelativeTime } from "@/pages/Profile/utils";

type Comment = {
  _id: string;
  text: string;
  commenter_id: { _id: string; name: string; avatar?: string } | null;
  createdAt: string;
};
type CommentPage = { comments: Comment[]; nextCursor: string | null };

interface CommentsModalProps {
  postId: string;
  postImage?: string;
  postText?: string;
  onClose: () => void;
  onCommentPosted?: () => void;
}

export default function CommentsModal({ postId, postImage, postText, onClose, onCommentPosted }: CommentsModalProps) {
  const endpoint = `/post/${encodeURIComponent(postId)}/comments`;
  const list = useRef<HTMLDivElement>(null);
  const pageRequest = useRef<AbortController | null>(null);
  const sendRequest = useRef(false);
  const showNewComment = useRef(false);
  const cursor = useRef<string | null | undefined>(undefined);
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [sendError, setSendError] = useState("");

  const loadPage = useCallback(async () => {
    if (pageRequest.current || cursor.current === null) return;
    const controller = new AbortController();
    pageRequest.current = controller;
    setLoading(true);
    setLoadError("");
    try {
      const { data } = await axiosCall.get<ApiEnvelope<CommentPage>>(endpoint, {
        params: { before: cursor.current },
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      cursor.current = data.data.nextCursor;
      setHasMore(cursor.current !== null);
      setComments(current => {
        const seen = new Set(current.map(comment => comment._id));
        const older = data.data.comments.filter(comment => {
          if (seen.has(comment._id)) return false;
          seen.add(comment._id);
          return true;
        });
        return [...current, ...older];
      });
    } catch (failure) {
      if (!controller.signal.aborted) setLoadError(errorMessage(failure, "Could not load comments."));
    } finally {
      if (pageRequest.current === controller) {
        pageRequest.current = null;
        setLoading(false);
      }
    }
  }, [endpoint]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active) void loadPage(); });
    return () => {
      active = false;
      pageRequest.current?.abort();
      pageRequest.current = null;
    };
  }, [loadPage]);

  useLayoutEffect(() => {
    if (!showNewComment.current) return;
    showNewComment.current = false;
    list.current?.scrollTo({ top: 0 });
  }, [comments]);

  function maybeLoadMore(element: HTMLDivElement) {
    const distance = element.scrollHeight - element.clientHeight;
    if (hasMore && !loadError && distance > 0 && element.scrollTop / distance > 0.7) {
      void loadPage();
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sendRequest.current) return;
    sendRequest.current = true;
    setSending(true);
    setSendError("");
    try {
      const { data } = await axiosCall.post<ApiEnvelope<Comment>>(endpoint, { text });
      const saved = data.data;
      showNewComment.current = true;
      setComments(current => [saved, ...current.filter(comment => comment._id !== saved._id)]);
      setDraft("");
      onCommentPosted?.();
    } catch (failure) {
      setSendError(errorMessage(failure, "Could not send your comment."));
    } finally {
      sendRequest.current = false;
      setSending(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-black/70 backdrop-blur-sm" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-60 flex h-[min(78dvh,44rem)] w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-white/10 bg-[#12121A] font-sans text-zinc-100 shadow-2xl outline-none">
          {postImage && <div className="hidden w-1/2 shrink-0 items-center bg-black/30 md:flex"><img src={postImage} alt="Post image" className="max-h-full w-full object-contain" /></div>}
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <Dialog.Title className="text-lg font-semibold">Comments</Dialog.Title>
              <Dialog.Close render={<Button type="button" variant="ghost" size="icon" aria-label="Close" className="rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white" />}>
                <X aria-hidden="true" />
              </Dialog.Close>
            </header>
            <div ref={list} onScroll={event => maybeLoadMore(event.currentTarget)} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 [overflow-anchor:none]">
              {postText && <Dialog.Description className="mb-4 border-b border-white/10 pb-3 text-sm break-words whitespace-pre-wrap text-zinc-300">{postText}</Dialog.Description>}
              {!loading && !comments.length && !loadError && <p className="text-sm text-zinc-400">No comments yet.</p>}
              <ul className="space-y-4">
                {comments.map(comment => {
                  const author = comment.commenter_id;
                  return (
                    <li key={comment._id} className="flex items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-violet-500/15 text-sm text-violet-200">
                        {author?.avatar ? <img src={author.avatar} alt="" className="size-full object-cover" /> : author?.name[0]?.toUpperCase() ?? "?"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          {author ? <Link to={`/profile/${author._id}`} onClick={onClose} className="text-sm font-semibold hover:text-violet-300 focus-visible:outline-2 focus-visible:outline-violet-400">{author.name}</Link>
                            : <span className="text-sm font-semibold">Deleted user</span>}
                          <time dateTime={comment.createdAt} className="text-xs text-zinc-400">{formatRelativeTime(comment.createdAt)}</time>
                        </div>
                        <p className="mt-0.5 text-sm break-words whitespace-pre-wrap text-zinc-200">{comment.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {loading && <p role="status" className="mt-3 text-sm text-zinc-400">Loading comments…</p>}
              {loadError && <p role="alert" className="mt-3 text-sm text-red-300">{loadError}</p>}
              {!loading && (loadError || hasMore) && <Button type="button" variant="ghost" onClick={() => void loadPage()} className="mt-3 rounded-lg text-violet-200 hover:bg-violet-500/15 hover:text-violet-100">{loadError ? "Try Again" : "Load Older Comments"}</Button>}
            </div>
            <form onSubmit={send} className="border-t border-white/10 p-3 sm:p-4">
              {sendError && <p role="alert" className="mb-2 text-sm text-red-300">{sendError}</p>}
              <div className="flex gap-2">
                <Input aria-label="Comment" placeholder="Write a comment…" value={draft} maxLength={1000} disabled={sending}
                  onChange={event => setDraft(event.target.value)} className="h-10 rounded-lg border-white/10 bg-white/5 text-base text-zinc-100 focus-visible:ring-violet-400" />
                <Button type="submit" disabled={sending || !draft.trim()} aria-busy={sending}
                  className="h-10 rounded-lg bg-violet-600 px-3 text-white hover:bg-violet-500 focus-visible:ring-violet-400">
                  {sending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Send aria-hidden="true" />}
                  Send
                </Button>
              </div>
            </form>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
