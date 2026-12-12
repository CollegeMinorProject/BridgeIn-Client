import { useRef, useState } from "react";
import { toast } from "sonner";
import axiosCall from "@/lib/axiosCall";
import type { ApiEnvelope } from "@/pages/Profile/types";
import { errorMessage } from "@/pages/Profile/utils";

type Likes = { isLikedByMe: boolean; likesCount: number };

export function usePostActions(postId: string, initial: Likes, openComments = false) {
  const [likes, setLikes] = useState<Likes | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(openComments);
  const [liking, setLiking] = useState(false);
  const request = useRef(false);
  const current = likes ?? initial;

  async function toggleLike() {
    if (request.current) return;
    request.current = true;
    setLiking(true);
    try {
      const { data } = await axiosCall.post<ApiEnvelope<Likes>>(
        `/post/${encodeURIComponent(postId)}/likeanddislike`, { liked: !current.isLikedByMe },
      );
      setLikes(data.data);
    } catch (failure) {
      toast.error(errorMessage(failure, "Could not update your like."));
    } finally {
      request.current = false;
      setLiking(false);
    }
  }

  return { ...current, commentsOpen, setCommentsOpen, liking, toggleLike };
}
