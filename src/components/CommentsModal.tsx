import { Dialog } from "@base-ui/react/dialog";
import { motion, useReducedMotion } from "framer-motion";
import { CircleAlert, LoaderCircle, MessageCircle, Send, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DeleteItemMenu from "@/components/DeleteItemMenu";
import axiosCall from "@/lib/axiosCall";
import { cn } from "@/lib/utils";
import { useAuthTokenStore } from "@/store/AuthStore";
import type { ApiEnvelope } from "@/pages/Profile/types";
import { errorMessage, formatRelativeTime, getInitials } from "@/pages/Profile/utils";

type Comment = {
  _id: string;
  text: string;
  commenter_id: { _id: string; name: string; avatar?: string } | null;
  createdAt: string;
};
type CommentPage = { comments: Comment[]; nextCursor: string | null };

interface CommentsModalProps {
  postId: string;
  postAuthorId?: string;
  postImage?: string;
  postText?: string;
  onClose: () => void;
  onCommentPosted?: () => void;
  onCommentDeleted?: () => void;
}

export default function CommentsModal({
  postId, postAuthorId, postImage, postText, onClose, onCommentPosted, onCommentDeleted,
}: CommentsModalProps) {
  const endpoint = `/post/${encodeURIComponent(postId)}/comments`;
  const currentUserId = useAuthTokenStore(state => state.user?._id);
  const reducedMotion = useReducedMotion();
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
  const [sendStatus, setSendStatus] = useState("");
  const [deletingIds, setDeletingIds] = useState<ReadonlySet<string>>(new Set());
  const [deleteError, setDeleteError] = useState("");
  const [deleteStatus, setDeleteStatus] = useState("");

  async function deleteComment(commentId: string) {
    if (deletingIds.has(commentId)) return;
    setDeletingIds(current => new Set(current).add(commentId));
    setDeleteError("");
    setDeleteStatus("");
    try {
      await axiosCall.delete(`/post/comments/${encodeURIComponent(commentId)}`);
      setComments(current => current.filter(comment => comment._id !== commentId));
      onCommentDeleted?.();
      setDeleteStatus("Comment deleted.");
    } catch (failure) {
      setDeleteError(errorMessage(failure, "Could not delete the comment."));
    } finally {
      setDeletingIds(current => {
        const remaining = new Set(current);
        remaining.delete(commentId);
        return remaining;
      });
    }
  }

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
    setSendStatus("");
    try {
      const { data } = await axiosCall.post<ApiEnvelope<Comment>>(endpoint, { text });
      const saved = data.data;
      showNewComment.current = true;
      setComments(current => [saved, ...current.filter(comment => comment._id !== saved._id)]);
      setDraft("");
      setSendStatus("Comment posted.");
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
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-foreground/45 dark:bg-background/75" />
        <Dialog.Viewport className="fixed inset-0 z-60 flex items-end justify-center sm:items-center sm:p-6">
          <Dialog.Popup
            render={<motion.div initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} />}
            className={cn(
              "grid h-[min(84dvh,43rem)] w-full grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-t-2xl border border-border bg-popover font-sans text-popover-foreground shadow-2xl outline-none sm:h-[min(78dvh,43rem)] sm:rounded-xl",
              postImage ? "max-w-5xl" : "max-w-xl",
            )}
          >
            <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2 sm:px-6">
              <Dialog.Title className="text-lg font-semibold tracking-tight">Comments</Dialog.Title>
              <Dialog.Close
                render={<Button type="button" variant="ghost" size="icon" aria-label="Close comments"
                  className="size-11 touch-manipulation rounded-lg text-muted-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none" />}
              >
                <X aria-hidden="true" />
              </Dialog.Close>
            </header>

            <div
              ref={list}
              role="region"
              aria-label="Comment thread"
              tabIndex={0}
              onScroll={event => maybeLoadMore(event.currentTarget)}
              className="min-h-0 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [overflow-anchor:none]"
            >
              <div className={cn("min-h-full", postImage && "md:grid md:grid-cols-[minmax(0,9fr)_minmax(0,11fr)]")}>
                {postImage && (
                  <div className="grid place-items-center border-b border-border bg-muted md:sticky md:top-0 md:self-start md:border-r md:border-b-0">
                    <img
                      src={postImage}
                      alt="Post attachment"
                      width={640}
                      height={480}
                      className="h-44 w-full object-contain sm:h-52 md:h-[calc(min(78dvh,43rem)-7.5rem)]"
                    />
                  </div>
                )}
                <div className="min-w-0 px-4 py-4 sm:px-6 sm:py-5">
                  {postText && (
                    <Dialog.Description className="mb-5 border-b border-border pb-4 text-sm leading-relaxed break-words whitespace-pre-wrap">
                      {postText}
                    </Dialog.Description>
                  )}
                  {!loading && !comments.length && !loadError && (
                    <div className="grid justify-items-center gap-2 px-3 py-8 text-center text-muted-foreground">
                      <MessageCircle aria-hidden="true" className="size-6" />
                      <p className="text-sm font-medium">No comments yet.</p>
                    </div>
                  )}
                  {comments.length > 0 && (
                    <ul aria-label="Comments" className="divide-y divide-border">
                      {comments.map(comment => {
                        const author = comment.commenter_id;
                        const canDelete = currentUserId && (currentUserId === author?._id || currentUserId === postAuthorId);
                        return (
                          <li key={comment._id} className="flex items-start gap-3 py-4 first:pt-0">
                            <Avatar aria-hidden="true" className="size-9 shrink-0">
                              {author?.avatar && <AvatarImage src={author.avatar} alt="" />}
                              <AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">
                                {author ? getInitials(author.name) : "?"}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                {author ? (
                                  <Link to={`/profile/${author._id}`} onClick={onClose}
                                    className="rounded-sm text-sm font-semibold break-words underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                                    {author.name}
                                  </Link>
                                ) : <span className="text-sm font-semibold">Deleted user</span>}
                                <time dateTime={comment.createdAt} className="text-xs text-muted-foreground">
                                  {formatRelativeTime(comment.createdAt)}
                                </time>
                              </div>
                              <p className="mt-1 text-sm leading-relaxed break-words whitespace-pre-wrap">{comment.text}</p>
                            </div>
                            {canDelete && (
                              <DeleteItemMenu item="comment" deleting={deletingIds.has(comment._id)}
                                onDelete={() => void deleteComment(comment._id)} />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {loading && (
                    <p role="status" className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
                      <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> Loading comments…
                    </p>
                  )}
                  {loadError && (
                    <p role="alert" className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm break-words">
                      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
                      {loadError}
                    </p>
                  )}
                  {!loading && (loadError || hasMore) && (
                    <Button type="button" variant="ghost" onClick={() => void loadPage()}
                      className="mt-2 h-11 touch-manipulation rounded-lg text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
                      {loadError ? "Try Again" : "Load Older Comments"}
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <footer className="border-t border-border bg-popover">
              <form onSubmit={send} className={cn("px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6", postImage && "md:ml-auto md:w-[55%]")}>
                {sendError && <p role="alert" className="mb-2 text-sm break-words">{sendError}</p>}
                {deleteError && <p role="alert" className="mb-2 text-sm break-words">{deleteError}</p>}
                <p role="status" className="sr-only">{sendStatus}</p>
                <p role="status" className="sr-only">{deleteStatus}</p>
                <div className="flex items-center gap-2">
                  <Input
                    aria-label="Comment"
                    name="comment"
                    autoComplete="off"
                    placeholder="Write a comment…"
                    value={draft}
                    maxLength={1000}
                    readOnly={sending}
                    onChange={event => setDraft(event.target.value)}
                    className="h-11 rounded-lg text-base focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none md:text-base"
                  />
                  <Button type="submit" disabled={sending || !draft.trim()} aria-busy={sending}
                    className="h-11 touch-manipulation gap-2 rounded-lg px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
                    {sending
                      ? <LoaderCircle data-icon="inline-start" aria-hidden="true" className="motion-safe:animate-spin" />
                      : <Send data-icon="inline-start" aria-hidden="true" />}
                    {sending ? "Sending…" : "Send"}
                  </Button>
                </div>
              </form>
            </footer>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
