
import { useEffect, useState, FormEvent } from "react";

interface CommentUser {
  _id: string;
  name: string;
  avatar?: string;
}

interface Comment {
  _id: string;
  text: string;
  commenter_id: CommentUser;
  createdAt: string;
}

interface CommentsModalProps {
  postId: string;
  postImage?: string;
  postText?: string;
  isLoggedIn: boolean;
  accessToken?: string | null;

  // Supply the actual URLs from your comment routes.
  commentsUrl: string;
  addCommentUrl: string;

  onLogin: () => void;
  onProfileClick: (userId: string) => void;
  onClose: () => void;
}

function extractComments(response: any): Comment[] {
  // Supports common ApiResponse structures.
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
}

export default function CommentsModal({
  postId,
  postImage,
  postText,
  isLoggedIn,
  accessToken,
  commentsUrl,
  addCommentUrl,
  onLogin,
  onProfileClick,
  onClose,
}: CommentsModalProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchComments = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(commentsUrl, {
          method: "GET",
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Could not load comments.");
        }

        const result = await response.json();

        if (!cancelled) {
          setComments(extractComments(result));
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Something went wrong."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchComments();

    return () => {
      cancelled = true;
    };
  }, [commentsUrl]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isLoggedIn || !accessToken) {
      onLogin();
      return;
    }

    const text = newComment.trim();

    if (!text || submitting) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(addCommentUrl, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ text }),
      });

      if (response.status === 401) {
        onLogin();
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to add your comment.");
      }

      const result = await response.json();

      // The create endpoint currently returns the comment document.
      const createdComment: Comment =
        result?.data?.data ?? result?.data ?? result;

      if (!createdComment?._id) {
        throw new Error(
          "Comment was saved, but the response format was unexpected."
        );
      }

      // Fetch again so the newly added comment includes populated user data.
      const refreshResponse = await fetch(commentsUrl, {
        credentials: "include",
      });

      if (refreshResponse.ok) {
        const refreshed = await refreshResponse.json();
        setComments(extractComments(refreshed));
      } else {
        setComments((previous) => [createdComment, ...previous]);
      }

      setNewComment("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (date: string) => {
    const elapsed = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(elapsed / 60000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;

    const days = Math.floor(hours / 24);
    return `${days}d`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative flex h-[90vh] w-full max-w-6xl overflow-hidden rounded-xl bg-[#202126] text-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Post image */}
        <div className="hidden w-1/2 items-center justify-center bg-black md:flex">
          {postImage ? (
            <img
              src={postImage}
              alt="Post"
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="p-8 text-gray-400">{postText}</div>
          )}
        </div>

        {/* Comments panel */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-700 px-5">
            <h2 className="font-semibold">Comments</h2>

            <button
              onClick={onClose}
              className="text-2xl text-gray-400 hover:text-white"
              aria-label="Close comments"
            >
              &times;
            </button>
          </div>

          {/* Mobile post preview */}
          {postImage && (
            <div className="h-40 shrink-0 bg-black md:hidden">
              <img
                src={postImage}
                alt="Post"
                className="h-full w-full object-contain"
              />
            </div>
          )}

          {/* Comment list */}
          <div className="flex-1 space-y-6 overflow-y-auto p-5">
            {postText && (
              <div className="border-b border-gray-700 pb-4 text-sm text-gray-300">
                {postText}
              </div>
            )}

            {loading && (
              <p className="text-center text-sm text-gray-400">
                Loading comments...
              </p>
            )}

            {!loading && comments.length === 0 && !error && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <h3 className="text-lg font-semibold">No comments yet</h3>
                <p className="mt-2 text-sm text-gray-400">
                  Be the first to comment.
                </p>
              </div>
            )}

            {comments.map((comment) => (
              <div key={comment._id} className="flex gap-3">
                <button
                  onClick={() =>
                    comment.commenter_id?._id &&
                    onProfileClick(comment.commenter_id._id)
                  }
                  className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-gray-700"
                  aria-label="Open commenter profile"
                >
                  {comment.commenter_id?.avatar ? (
                    <img
                      src={comment.commenter_id.avatar}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-sm">
                      {comment.commenter_id?.name?.[0] ?? "?"}
                    </span>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm">
                    <button
                      onClick={() =>
                        comment.commenter_id?._id &&
                        onProfileClick(comment.commenter_id._id)
                      }
                      className="mr-2 font-semibold hover:text-gray-300"
                    >
                      {comment.commenter_id?.name ?? "Unknown user"}
                    </button>
                    {comment.text}
                  </p>

                  <span className="mt-2 block text-xs text-gray-400">
                    {formatDate(comment.createdAt)}
                  </span>
                </div>
              </div>
            ))}

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}
          </div>

          {/* Add comment */}
          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 items-center gap-3 border-t border-gray-700 p-4"
          >
            <input
              type="text"
              value={newComment}
              onChange={(event) => setNewComment(event.target.value)}
              onFocus={() => {
                if (!isLoggedIn) onLogin();
              }}
              placeholder={
                isLoggedIn ? "Add a comment..." : "Log in to comment..."
              }
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
              maxLength={1000}
            />

            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="font-semibold text-blue-400 hover:text-blue-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? "Posting..." : "Post"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

