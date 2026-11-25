// components/PostCard.tsx
import CommentsModal from "@/components/CommentsModal";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { usePostActions } from "@/hooks/usePostActions";
import { Heart, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { getInitials } from "../../Profile/utils";

export type Post = {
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

export default function PostCard({ post }: { post: Post }) {
  const { isLikedByMe, likesCount, commentsOpen, setCommentsOpen, liking, toggleLike } =
    usePostActions(post.id, { isLikedByMe: post.isLikedByMe, likesCount: post.likes });
  const [savedCommentCount, setSavedCommentCount] = useState(0);
  const textOnly = !post.imageUrl;
  const likeAction = isLikedByMe ? "Unlike" : "Like";
  const formattedLikes = likesCount.toLocaleString();
  const formattedComments = Math.max(post.comments, savedCommentCount).toLocaleString();
  const textAction = "inline-flex min-h-9 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-zinc-400 transition-colors hover:bg-violet-500/10 hover:text-violet-200 focus-visible:outline-2 focus-visible:outline-violet-400";
  const author = (
    <>
      <Avatar aria-hidden="true" className="size-9 after:border-white/10">
        {post.avatarUrl && <AvatarImage src={post.avatarUrl} alt="" />}
        <AvatarFallback className="bg-white/5 font-semibold text-violet-400">
          {getInitials(post.username)}
        </AvatarFallback>
      </Avatar>
      <div className="flex flex-col">
        <span className="text-sm font-semibold text-zinc-100">{post.username}</span>
        <span className="text-xs text-zinc-400">{post.timeAgo}</span>
      </div>
    </>
  );

  return (
    <div className="flex justify-center px-4 lg:px-8">
      <article
        className={cn(
          "w-full lg:max-w-xl",
          "animate-in fade-in slide-in-from-bottom-2 duration-500",
          "overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl shadow-black/40",
          "transition-all duration-300 hover:border-white/20",
          textOnly && "bg-[#12121A]",
        )}
      >
        <div className="p-4">
          {post.authorId ? (
            <Link
              to={`/profile/${post.authorId}`}
              className="inline-flex max-w-full items-center gap-3 rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-violet-400"
            >
              {author}
            </Link>
          ) : (
            <div className="flex items-center gap-3">{author}</div>
          )}
        </div>
        {post.imageUrl && (
          <div className="relative">
            <div className="pointer-events-none absolute -inset-10 -z-10 bg-violet-500/10 blur-3xl" />
            <img
              src={post.imageUrl}
              alt="Post content"
              className="aspect-square w-full object-cover sm:aspect-4/3"
            />
          </div>
        )}
        {textOnly && (
          <p className="px-4 pt-1 pb-5 text-base leading-relaxed break-words whitespace-pre-wrap text-zinc-100 sm:px-5 sm:text-lg">
            {post.caption}
          </p>
        )}

        <div className={cn("flex items-center", textOnly ? "gap-1 border-t border-white/10 bg-black/15 px-2 py-1.5 sm:px-3" : "gap-4 px-4 pt-3")}>
          <button
            type="button"
            onClick={() => void toggleLike()}
            disabled={liking}
            aria-label={textOnly ? `${likeAction}, ${formattedLikes} likes` : likeAction}
            aria-pressed={isLikedByMe}
            className={textOnly ? textAction : "group transition-transform duration-200 hover:scale-110"}
          >
            <Heart
              className={cn(textOnly ? "size-[18px]" : "size-6", isLikedByMe ? "text-red-500" : "text-zinc-300")}
              fill={isLikedByMe ? "currentColor" : "none"}
              strokeWidth={1.75}
            />
            {textOnly && <span className="tabular-nums">{formattedLikes}</span>}
          </button>
          <button
            type="button"
            aria-label={`Comment, ${formattedComments} comments`}
            onClick={() => setCommentsOpen(true)}
            className={textOnly ? textAction : "inline-flex items-center gap-2 text-sm text-zinc-300 transition-transform duration-200 hover:scale-110"}
          >
            <MessageCircle
              className={cn(textOnly ? "size-[18px]" : "size-6", "text-zinc-300")}
              strokeWidth={1.75}
            />
            <span className="tabular-nums">{formattedComments}</span>
          </button>
        </div>

        {!textOnly && <div className="space-y-1 px-4 pb-4 pt-2">
          <p className="text-sm font-semibold text-zinc-100">
            {formattedLikes} likes
          </p>
          <p className="text-sm text-zinc-300">
            <span className="font-semibold text-zinc-100">{post.username}</span>{" "}
            {post.caption}
          </p>
        </div>}
      </article>
      {commentsOpen && (
        <CommentsModal key={post.id} postId={post.id} postImage={post.imageUrl} postText={post.caption}
          onClose={() => setCommentsOpen(false)}
          onCommentPosted={() => setSavedCommentCount(count => Math.max(post.comments, count) + 1)} />
      )}
    </div>
  );
}
