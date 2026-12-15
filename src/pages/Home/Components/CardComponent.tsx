import CommentsModal from "@/components/CommentsModal";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { usePostActions } from "@/hooks/usePostActions";
import { Heart, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { getInitials } from "../../Profile/utils";

type Post = {
  id: string;
  authorId?: string;
  username: string;
  avatarUrl?: string;
  imageUrl?: string;
  caption: string;
  likes: number;
  comments: number;
  isLikedByMe: boolean;
  timeAgo: string;
};

const actionClass =
  "h-11 touch-manipulation gap-2 rounded-lg px-2.5 text-sm text-muted-foreground tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";

export default function PostCard({ post, openComments = false }: { post: Post; openComments?: boolean }) {
  const { isLikedByMe, likesCount, commentsOpen, setCommentsOpen, liking, toggleLike } =
    usePostActions(post.id, { isLikedByMe: post.isLikedByMe, likesCount: post.likes }, openComments);
  const [commentCountDelta, setCommentCountDelta] = useState(0);
  const formattedLikes = likesCount.toLocaleString();
  const formattedComments = Math.max(0, post.comments + commentCountDelta).toLocaleString();
  const author = (
    <>
      <Avatar aria-hidden="true" className="size-10 shrink-0">
        {post.avatarUrl && <AvatarImage src={post.avatarUrl} alt="" />}
        <AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">
          {getInitials(post.username)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold break-words">{post.username}</h2>
        {post.timeAgo && <p className="mt-0.5 text-xs text-muted-foreground">{post.timeAgo}</p>}
      </div>
    </>
  );

  return (
    <article className="min-w-0 rounded-xl border border-border bg-card text-card-foreground">
      <header className="px-4 pt-4 sm:px-5 sm:pt-5">
        {post.authorId ? (
          <Link
            to={`/profile/${post.authorId}`}
            className="inline-flex max-w-full items-center gap-3 rounded-md underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {author}
          </Link>
        ) : (
          <div className="flex items-center gap-3">{author}</div>
        )}
      </header>
      {post.caption && (
        <p className="mt-3 px-4 text-[0.9375rem] leading-relaxed break-words whitespace-pre-wrap sm:px-5">
          {post.caption}
        </p>
      )}
      {post.imageUrl && (
        <img
          src={post.imageUrl}
          alt="Post attachment"
          loading="lazy"
          decoding="async"
          width={640}
          height={480}
          className="mt-4 aspect-4/3 w-full border-y border-border bg-muted object-cover"
        />
      )}
      <footer className={cn("mt-4 flex items-center gap-1 px-3 py-1 sm:px-4", !post.imageUrl && "border-t border-border")}>
        <Button
          type="button"
          variant="ghost"
          onClick={() => void toggleLike()}
          disabled={liking}
          aria-label={`${isLikedByMe ? "Unlike" : "Like"}, ${formattedLikes} likes`}
          aria-pressed={isLikedByMe}
          className={cn(actionClass, isLikedByMe && "text-primary")}
        >
          <Heart data-icon="inline-start" aria-hidden="true" fill={isLikedByMe ? "currentColor" : "none"} />
          {formattedLikes}
        </Button>
        <Button
          type="button"
          variant="ghost"
          aria-label={`Comment, ${formattedComments} comments`}
          onClick={() => setCommentsOpen(true)}
          className={actionClass}
        >
          <MessageCircle data-icon="inline-start" aria-hidden="true" />
          {formattedComments}
        </Button>
      </footer>
      {commentsOpen && (
        <CommentsModal key={post.id} postId={post.id} postAuthorId={post.authorId} postImage={post.imageUrl} postText={post.caption}
          onClose={() => setCommentsOpen(false)}
          onCommentPosted={() => setCommentCountDelta(delta => delta + 1)}
          onCommentDeleted={() => setCommentCountDelta(delta => delta - 1)} />
      )}
    </article>
  );
}
