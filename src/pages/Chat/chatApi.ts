import type { Socket } from "socket.io-client";

export type Participant = { id: string; name: string; avatar?: string };
export type Thread = {
  id: string;
  participant: Participant;
  lastMessage: string;
  updatedAt: string;
  unreadCount: number;
};
export type Message = {
  _id: string;
  conversationId: string;
  senderId: string;
  text: string;
  image?: string | null;
  createdAt: string;
  pending?: boolean;
};
export type MessageEvent = { message: Message; conversation: Thread; online?: boolean };
export type MessageBatch = { messages: Message[]; hasMore: boolean };

export async function chatRequest<T>(socket: Socket | null, event: string, payload = {}): Promise<T> {
  if (!socket?.connected) throw new Error("Chat is disconnected. Try again when it reconnects.");
  let response: { data: T } | { error: string };
  try {
    response = await socket.timeout(10000).emitWithAck(event, payload);
  } catch {
    throw new Error("Chat did not respond. Check your connection and try again.");
  }
  if ("error" in response) throw new Error(response.error);
  return response.data;
}

export function upsertThread(threads: Thread[], thread: Thread) {
  const previous = threads.find((item) => item.id === thread.id);
  if (previous && previous.updatedAt > thread.updatedAt) return threads;
  return [thread, ...threads.filter((item) => item.id !== thread.id)]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function mergeMessages(current: Message[], incoming: Message[]) {
  const byId = new Map([...current, ...incoming].map((message) => [message._id, message]));
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a._id.localeCompare(b._id));
}
