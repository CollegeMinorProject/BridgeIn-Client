import DeleteItemMenu from "@/components/DeleteItemMenu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { usePostActions } from "@/hooks/usePostActions";
import { Badge } from "@/components/ui/badge";
import CommentsModal from "@/components/CommentsModal";
import { Heart, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import axiosCall from "@/lib/axiosCall";
import type { ProfilePost, ProfileUser } from "../types";
import { errorMessage, formatRelativeTime, getInitials } from "../utils";
import GlassCard from "./GlassCard";

interface ProfilePostCardProps {
  post: ProfilePost;
  author: ProfileUser;
  isOwner: boolean;
  onPostDeleted: (postId: string) => void;
}

export default function ProfilePostCard({ post, author, isOwner, onPostDeleted }: ProfilePostCardProps) {
  const { isLikedByMe, likesCount, commentsOpen, setCommentsOpen, liking, toggleLike } =
    usePostActions(post._id, { isLikedByMe: post.isLikedByMe ?? false, likesCount: post.likesCount ?? post.totalLikes ?? 0 });
  const [commentCountDelta, setCommentCountDelta] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const timestamp = formatRelativeTime(post.createdAt);

  async function deletePost() {
    if (!isOwner || deleting) return;
    setDeleting(true);
    try {
      await axiosCall.delete(`/post/${post._id}`);
      onPostDeleted(post._id);
      toast.success("Post deleted");
    } catch (error) {
      toast.error(errorMessage(error, "Could not delete the post."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <GlassCard className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar className="size-10 shrink-0" aria-hidden="true">
            {author.avatar && <AvatarImage src={author.avatar} alt="" />}
            <AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">
              {getInitials(author.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-sm font-medium text-foreground">
                {author.name}
              </span>
              {isOwner && (
                <Badge
                  variant="outline"
                  className="h-5 rounded-full border-border bg-secondary px-2 text-xs text-primary"
                >
                  You
                </Badge>
              )}
            </div>
            {timestamp && <span className="text-sm text-muted-foreground">{timestamp}</span>}
          </div>
          {isOwner && (
            <DeleteItemMenu item="post" deleting={deleting} onDelete={() => void deletePost()} />
          )}
        </div>

        {post.text && (
          <p className="text-[0.9375rem] leading-relaxed wrap-anywhere whitespace-pre-line">
            {post.text}
          </p>
        )}

        {post.image && (
          <img
            src={post.image}
            alt={post.text ? "Post attachment" : "Post image"}
            width={640}
            height={480}
            loading="lazy"
            decoding="async"
            className="max-h-96 w-full rounded-lg border border-border object-cover"
          />
        )}

        {!post.text && !post.image && (
          <p className="text-sm text-muted-foreground">This post has no content.</p>
        )}

        <footer className="flex items-center gap-1 border-t border-border pt-2 text-muted-foreground">
          <Button type="button" variant="ghost" onClick={() => void toggleLike()} disabled={liking}
            aria-label={`${isLikedByMe ? "Unlike" : "Like"}, ${likesCount.toLocaleString()} likes`} aria-pressed={isLikedByMe}
            className="h-11 touch-manipulation gap-2 rounded-lg px-2.5 text-sm tabular-nums transition-colors aria-pressed:text-primary focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
            <Heart data-icon="inline-start" aria-hidden="true" fill={isLikedByMe ? "currentColor" : "none"} />
            {likesCount.toLocaleString()}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setCommentsOpen(true)}
            className="h-11 touch-manipulation gap-2 rounded-lg px-2.5 text-sm tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
            aria-haspopup="dialog" aria-label="View comments">
            <MessageCircle data-icon="inline-start" aria-hidden="true" />
            {Math.max(0, (post.commentsCount ?? 0) + commentCountDelta).toLocaleString()}
            <span className="sr-only sm:not-sr-only">Comments</span>
          </Button>
        </footer>
      </GlassCard>

      {commentsOpen && (
        <CommentsModal
          key={post._id}
          postId={post._id}
          postAuthorId={author._id}
          postImage={post.image}
          postText={post.text}
          onCommentPosted={() => setCommentCountDelta(delta => delta + 1)}
          onCommentDeleted={() => setCommentCountDelta(delta => delta - 1)}
          onClose={() => setCommentsOpen(false)}
        />
      )}
    </>
  );
}
