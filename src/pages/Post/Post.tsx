import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import axiosCall from "@/lib/axiosCall";
import PostCard from "../Home/Components/CardComponent";
import type { ApiEnvelope } from "../Profile/types";
import { errorMessage, formatRelativeTime } from "../Profile/utils";

type PostDetails = {
  _id: string;
  text: string;
  image?: string;
  createdAt: string;
  author?: { _id: string; name: string; avatar?: string } | null;
  likesCount: number;
  commentsCount: number;
  isLikedByMe: boolean;
};

function PostDetailsPage({ id, openComments }: { id: string; openComments: boolean }) {
  const [post, setPost] = useState<PostDetails | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void axiosCall.get<ApiEnvelope<PostDetails>>(`/post/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setPost(data.data); })
      .catch(failure => {
        if (!controller.signal.aborted) setError(errorMessage(failure, "Could not open this post."));
      });
    return () => controller.abort();
  }, [id]);

  return (
    <section className="mx-auto max-w-2xl space-y-4 px-4 py-6" aria-labelledby="post-title">
      <h1 id="post-title" className="text-xl font-semibold">Post</h1>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!post && !error && <p role="status" className="text-sm text-muted-foreground">Loading post…</p>}
      {post && (
        <PostCard openComments={openComments} post={{
          id: post._id,
          authorId: post.author?._id,
          username: post.author?.name ?? "Unknown user",
          avatarUrl: post.author?.avatar,
          imageUrl: post.image,
          caption: post.text,
          likes: post.likesCount,
          comments: post.commentsCount,
          isLikedByMe: post.isLikedByMe,
          timeAgo: formatRelativeTime(post.createdAt) ?? "",
        }} />
      )}
    </section>
  );
}

export default function Post() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const openComments = params.get("comments") === "1";
  return id ? <PostDetailsPage key={`${id}-${openComments}`} id={id} openComments={openComments} /> : null;
}
