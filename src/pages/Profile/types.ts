import type { UserRole } from "@/store/AuthStore";

/** Standard envelope returned by the backend's ApiResponse helper. */
export interface ApiEnvelope<T> {
  statusCode: number;
  data: T;
  message: string;
  success: boolean;
}

/**
 * Shape returned by GET /user/profile/:id.
 * headline / bio / location / company are optional because they are not part of
 * the current User model — they are rendered only when a deployment provides them.
 */
export interface ProfileUser {
  _id: string;
  name: string;
  email?: string;
  avatar?: string;
  role: UserRole;
  bio?: string;
  description?: string;
  skills?: string[];
  headline?: string;
  location?: string;
  company?: string;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  isFollowing?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/** Shape returned by GET /user/post/:limit/:page (with optional richer fields). */
export interface ProfilePost {
  _id: string;
  text?: string;
  image?: string;
  belong_to?: string | { _id: string; name?: string; avatar?: string };
  createdAt?: string;
  updatedAt?: string;
  likesCount?: number;
  isLikedByMe?: boolean;
  commentsCount?: number;
  totalLikes?: number;
}

export interface ProfilePostsData {
  posts: ProfilePost[];
  totalCount?: number;
  totalPages?: number;
  currentPage?: number;
}

/** /post/jobs populates posted_by with { _id, name, email }. */
export interface JobEmployer {
  _id: string;
  name?: string;
  email?: string;
}

/** Shape returned by GET /post/jobs, scoped to the recruiter on the client. */
export interface RecruiterJob {
  _id: string;
  title: string;
  posted_by: string | JobEmployer;
  company_name?: string;
  location?: string;
  job_type?: string;
  description?: string;
  requirements?: string | string[];
  skills_required?: string[];
  image?: string;
  isOpen?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type ProfileView = "posts" | "jobs";

/** Modal workflows wired to existing backend endpoints. */
export type ProfileDialogMode = "post" | "job" | "message";
