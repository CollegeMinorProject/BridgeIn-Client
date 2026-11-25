import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import axiosCall from "@/lib/axiosCall";
import { useNotificationStore } from "@/store/NotificationStore";

export type NotificationEntry = {
  id: string;
  type: "like" | "comment" | "follow" | "job_status" | "interview_invite" | "direct_message";
  reference_type?: "Post" | "JobApplication" | "InterviewSession" | "Conversation";
  reference_id?: string;
  senderName?: string;
  isRead: boolean;
  createdAt: string;
};

type UnreadCounts = { total: number; jobs: number };
type NotificationPage = {
  items: NotificationEntry[];
  unread: UnreadCounts;
  nextCursor: string | null;
};

function errorMessage(error: unknown, fallback: string) {
  return axios.isAxiosError(error) ? error.response?.data?.message ?? fallback : fallback;
}

export function useNotification() {
  const [items, setItems] = useState<NotificationEntry[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [readingId, setReadingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);

  const updateCounts = useCallback(({ total, jobs }: UnreadCounts) => {
    const store = useNotificationStore.getState();
    store.changeNotification(total);
    store.changeJobNotification(jobs);
  }, []);

  const fetchPage = useCallback(async (before?: string) => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await axiosCall.get<{ data: NotificationPage }>("/notifications", {
        params: { before },
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const page = response.data.data;
      setItems(current => before ? [...(current ?? []), ...page.items] : page.items);
      setNextCursor(page.nextCursor);
      updateCounts(page.unread);
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure, "Could not load notifications."));
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }, [updateCounts]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void fetchPage();
    });
    return () => {
      active = false;
      request.current?.abort();
      request.current = null;
    };
  }, [fetchPage]);

  function load(before?: string) {
    if (request.current) return;
    setLoading(true);
    setError("");
    return fetchPage(before);
  }

  async function markRead(id: string) {
    if (readingId || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setReadingId(id);
    setError("");
    try {
      const response = await axiosCall.patch<{ data: { unread: UnreadCounts } }>(
        `/notifications/${encodeURIComponent(id)}/read`,
        undefined,
        { signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      setItems(current => current?.map(item => item.id === id ? { ...item, isRead: true } : item) ?? null);
      updateCounts(response.data.data.unread);
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure, "Could not mark the notification as read."));
    } finally {
      if (request.current === controller) {
        request.current = null;
        setReadingId(null);
      }
    }
  }

  return { items, nextCursor, loading, readingId, error, load, markRead };
}
