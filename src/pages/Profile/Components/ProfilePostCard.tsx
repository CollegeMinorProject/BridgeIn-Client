import { useState } from "react";
import { usePostActions } from "@/hooks/usePostActions";
import { Badge } from "@/components/ui/badge";
import CommentsModal from "@/components/CommentsModal";
import { Heart, MessageCircle } from "lucide-react";
import type { ProfilePost, ProfileUser } from "../types";
import { formatRelativeTime, getInitials } from "../utils";
import GlassCard from "./GlassCard";

interface ProfilePostCardProps {
  post: ProfilePost;
  author: ProfileUser;
  isOwner: boolean;
}

export default function ProfilePostCard({ post, author, isOwner }: ProfilePostCardProps) {
  const { isLikedByMe, likesCount, commentsOpen, setCommentsOpen, liking, toggleLike } =
    usePostActions(post._id, { isLikedByMe: post.isLikedByMe ?? false, likesCount: post.likesCount ?? post.totalLikes ?? 0 });
  const [commentsCount, setCommentsCount] = useState(0);
  const timestamp = formatRelativeTime(post.createdAt);

  return (
    <>
      <GlassCard hover className="flex h-full flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-violet-600/40 to-cyan-500/30 text-sm font-semibold text-zinc-100 ring-2 ring-violet-500/40">
            {author.avatar ? (
              <img
                src={author.avatar}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              getInitials(author.name)
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-sm font-medium text-zinc-100">
                {author.name}
              </span>
              {isOwner && (
                <Badge
                  variant="outline"
                  className="h-5 rounded-full border-violet-400/30 bg-violet-500/15 px-2 text-xs text-violet-300"
                >
                  You
                </Badge>
              )}
            </div>
            {timestamp && <span className="text-sm text-zinc-400">{timestamp}</span>}
          </div>
        </div>

        {post.text && (
          <p className="whitespace-pre-line break-words text-base font-normal text-zinc-300">
            {post.text}
          </p>
        )}

        {post.image && (
          <img
            src={post.image}
            alt={post.text ? "Post attachment" : "Post image"}
            loading="lazy"
            className="max-h-96 w-full rounded-lg border border-white/10 object-cover"
          />
        )}

        {!post.text && !post.image && (
          <p className="text-sm text-zinc-400">This post has no content.</p>
        )}

        <div className="mt-auto flex items-center gap-5 border-t border-white/10 pt-4 text-sm text-zinc-400">
          <button type="button" onClick={() => void toggleLike()} disabled={liking}
            aria-label={isLikedByMe ? "Unlike" : "Like"} aria-pressed={isLikedByMe}
            className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-violet-400">
            <Heart className={isLikedByMe ? "size-4 fill-current text-red-400" : "size-4 text-violet-400"} aria-hidden="true" />
            {likesCount}
          </button>
          <button
            type="button"
            onClick={() => setCommentsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-sm text-zinc-400 transition-all duration-300 hover:bg-white/[0.08] hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-500/50"
            aria-label="View comments"
          >
            <MessageCircle className="size-4 text-cyan-400" aria-hidden="true" />
            {Math.max(post.commentsCount ?? 0, commentsCount)}
            <span className="sr-only sm:not-sr-only">Comments</span>
          </button>
        </div>
      </GlassCard>

      {commentsOpen && (
        <CommentsModal
          key={post._id}
          postId={post._id}
          postImage={post.image}
          postText={post.text}
          onCommentPosted={() => setCommentsCount(count => Math.max(post.commentsCount ?? 0, count) + 1)}
          onClose={() => setCommentsOpen(false)}
        />
      )}
    </>
  );
}
