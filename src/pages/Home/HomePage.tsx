import { useEffect, useState } from "react";
import axiosCall from "@/lib/axiosCall";
import type { ApiEnvelope } from "../Profile/types";
import { errorMessage, formatRelativeTime } from "../Profile/utils";
import SearchBar from "./Components/SearchComponet";
import PostCard from "./Components/CardComponent";

type FeedPost = {
  _id: string;
  author: { _id: string; name: string; avatar?: string } | null;
  text: string;
  image?: string;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
  isLikedByMe: boolean;
};

export default function Home() {
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void axiosCall.get<ApiEnvelope<{ posts: FeedPost[] }>>("/user/feed", { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setPosts(data.data.posts); })
      .catch(failure => { if (!controller.signal.aborted) setError(errorMessage(failure, "Could not load your feed.")); });
    return () => controller.abort();
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0A0F]">
      <SearchBar />
      <div className="space-y-6 pb-6 pt-2 lg:pb-8">
        {error && <p role="alert" className="mx-auto max-w-xl px-4 text-sm text-red-200">{error}</p>}
        {!posts && !error && <p role="status" className="mx-auto max-w-xl px-4 text-sm text-zinc-400">Loading posts…</p>}
        {posts?.length === 0 && <p className="mx-auto max-w-xl px-4 text-sm text-zinc-400">No posts yet. Posts from people you follow will appear here.</p>}
        {posts?.map(post => (
          <PostCard key={post._id} post={{
            id: post._id,
            authorId: post.author?._id,
            username: post.author?.name ?? "Deleted user",
            avatarUrl: post.author?.avatar,
            imageUrl: post.image,
            caption: post.text,
            likes: post.likesCount,
            comments: post.commentsCount,
            isLikedByMe: post.isLikedByMe,
            timeAgo: formatRelativeTime(post.createdAt) ?? "",
          }} />
        ))}
      </div>
    </div>
  );
}
