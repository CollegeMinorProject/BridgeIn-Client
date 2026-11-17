// components/PostCard.tsx
import { useState } from "react";
import { Heart, MessageCircle, Send, Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";

export type Post = {
  id: string;
  username: string;
  avatarUrl?: string;
  imageUrl: string;
  caption: string;
  likes: number;
  comments: number;
  timeAgo: string;
};

function Avatar({
  username,
  avatarUrl,
}: {
  username: string;
  avatarUrl?: string;
}) {
  const initial = username.charAt(0).toUpperCase();
  return (
    <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={username}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-sm font-semibold text-violet-400">{initial}</span>
      )}
    </span>
  );
}

export default function PostCard({ post }: { post: Post }) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes);

  const toggleLike = () => {
    setLiked((prev) => !prev);
    setLikeCount((prev) => (liked ? prev - 1 : prev + 1));
  };

  return (
    // outer wrapper matches SearchBar's centering + width exactly
    <div className="flex justify-center px-4 lg:px-8">
      <article
        className={cn(
          "w-full lg:max-w-xl",
          "animate-in fade-in slide-in-from-bottom-2 duration-500",
          "overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl shadow-black/40",
          "transition-all duration-300 hover:border-white/20",
        )}
      >
        {/* header */}
        <div className="flex items-center gap-3 p-4">
          <Avatar username={post.username} avatarUrl={post.avatarUrl} />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-zinc-100">
              {post.username}
            </span>
            <span className="text-xs text-zinc-400">{post.timeAgo}</span>
          </div>
        </div>

        {/* image with ambient glow */}
        <div className="relative">
          <div className="pointer-events-none absolute -inset-10 -z-10 bg-violet-500/10 blur-3xl" />
          <img
            src={post.imageUrl}
            alt="Post content"
            className="aspect-square w-full object-cover sm:aspect-[4/3]"
          />
        </div>

        {/* actions */}
        <div className="flex items-center gap-4 px-4 pt-3">
          <button
            onClick={toggleLike}
            aria-label="Like"
            className="group transition-transform duration-200 hover:scale-110"
          >
            <Heart
              className={cn("size-6", liked ? "text-red-500" : "text-zinc-300")}
              fill={liked ? "currentColor" : "none"}
              strokeWidth={1.75}
            />
          </button>
          <button
            aria-label="Comment"
            className="transition-transform duration-200 hover:scale-110"
          >
            <MessageCircle
              className="size-6 text-zinc-300"
              strokeWidth={1.75}
            />
          </button>
          <button
            aria-label="Share"
            className="transition-transform duration-200 hover:scale-110"
          >
            <Send className="size-6 text-zinc-300" strokeWidth={1.75} />
          </button>
          <button
            onClick={() => setSaved((prev) => !prev)}
            aria-label="Save"
            className="ml-auto transition-transform duration-200 hover:scale-110"
          >
            <Bookmark
              className={cn(
                "size-6",
                saved ? "text-violet-400" : "text-zinc-300",
              )}
              fill={saved ? "currentColor" : "none"}
              strokeWidth={1.75}
            />
          </button>
        </div>

        {/* likes + caption */}
        <div className="space-y-1 px-4 pb-4 pt-2">
          <p className="text-sm font-semibold text-zinc-100">
            {likeCount.toLocaleString()} likes
          </p>
          <p className="text-sm text-zinc-300">
            <span className="font-semibold text-zinc-100">{post.username}</span>{" "}
            {post.caption}
          </p>
          {post.comments > 0 && (
            <button className="text-sm text-zinc-400 hover:text-zinc-300">
              View all {post.comments} comments
            </button>
          )}
        </div>
      </article>
    </div>
  );
}
