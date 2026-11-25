import type {
  ApiEnvelope,
  JobEmployer,
  ProfilePost,
  ProfilePostsData,
  RecruiterJob,
} from "./types";

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatCount(value: number | undefined): string {
  if (value == null) return "0";
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(value);
}

export function formatJoinedDate(value: string | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export function getEmployerId(job: RecruiterJob): string {
  const employer = job.posted_by as string | JobEmployer | null | undefined;
  if (typeof employer === "string") return employer;
  return employer?._id ?? "";
}

/** The user-posts endpoint can return either an envelope or a bare data object. */
export function extractPosts(
  payload: ApiEnvelope<ProfilePostsData> | ProfilePostsData | ProfilePost[] | null | undefined,
): ProfilePost[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if ("posts" in payload && Array.isArray(payload.posts)) return payload.posts;
  if ("data" in payload) return extractPosts(payload.data);
  return [];
}

export function jobsFromPayload(
  payload: ApiEnvelope<RecruiterJob[]> | RecruiterJob[] | null | undefined,
): RecruiterJob[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  return Array.isArray(payload.data) ? payload.data : [];
}

export function formatRelativeTime(value: string | undefined): string | null {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return null;
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function errorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null) {
    const candidate = error as {
      response?: { data?: { message?: unknown } };
      message?: unknown;
    };
    const message = candidate.response?.data?.message ?? candidate.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}
