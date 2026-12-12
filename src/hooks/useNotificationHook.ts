import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import axiosCall from "@/lib/axiosCall";
import { useNotificationStore } from "@/store/NotificationStore";
import { useSocketStore } from "@/store/SocketStore";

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
  const [page, setPage] = useState<NotificationPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [readingId, setReadingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const markAllOnOpen = useRef(true);
  const refreshPending = useRef(false);
  const socket = useSocketStore(state => state.socket);

  const updateCounts = useCallback(({ total, jobs }: UnreadCounts) => {
    const store = useNotificationStore.getState();
    store.changeNotification(total);
    store.changeJobNotification(jobs);
  }, []);

  const fetchPage = useCallback(async function fetchPage(before?: string) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    try {
      if (markAllOnOpen.current) {
        const { data } = await axiosCall.patch<{ data: { unread: UnreadCounts } }>(
          "/notifications/read-all",
          undefined,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        markAllOnOpen.current = false;
        updateCounts(data.data.unread);
      }
      const response = await axiosCall.get<{ data: NotificationPage }>("/notifications", {
        params: { before },
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const incoming = response.data.data;
      setPage(current => {
        if (!current) return incoming;
        if (before) return { ...incoming, items: [...current.items, ...incoming.items] };
        const last = incoming.items.at(-1)?.id;
        const overlap = current.items.findIndex(item => item.id === last);
        if (!incoming.nextCursor || overlap < 0 || overlap === current.items.length - 1) return incoming;
        return { ...incoming, items: [...incoming.items, ...current.items.slice(overlap + 1)], nextCursor: current.nextCursor };
      });
      setError("");
      updateCounts(incoming.unread);
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(errorMessage(failure, markAllOnOpen.current ? "Could not mark notifications as read." : "Could not load notifications."));
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
        if (refreshPending.current) {
          refreshPending.current = false;
          void fetchPage();
        }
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
      refreshPending.current = false;
    };
  }, [fetchPage]);

  useEffect(() => {
    function refresh() {
      if (request.current) {
        refreshPending.current = true;
        return;
      }
      setError("");
      void fetchPage();
    }
    socket?.on("notification:created", refresh);
    socket?.on("connect", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      socket?.off("notification:created", refresh);
      socket?.off("connect", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [socket, fetchPage]);

  function load(before?: string) {
    if (request.current) return;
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
      setPage(current => current && {
        ...current,
        items: current.items.map(item => item.id === id ? { ...item, isRead: true } : item),
      });
      updateCounts(response.data.data.unread);
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure, "Could not mark the notification as read."));
    } finally {
      if (request.current === controller) {
        request.current = null;
        setReadingId(null);
        if (refreshPending.current) {
          refreshPending.current = false;
          void fetchPage();
        }
      }
    }
  }

  return { items: page?.items ?? null, nextCursor: page?.nextCursor ?? null, loading, readingId, error, load, markRead };
}
