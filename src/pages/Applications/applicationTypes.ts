export type Application = {
  _id: string;
  status: "applied" | "accepted" | "rejected" | "interview_scheduled" | "cancelled" | "interviewing" | "hired";
  acceptedAt?: string;
  interviewAt?: string;
  job_post_id: { _id: string; title: string; company_name: string } | null;
  candidate_id: { _id: string; name: string } | null;
  resume_id: { _id: string; name?: string } | null;
};

export const statusLabels: Record<Application["status"], string> = {
  applied: "Under Review",
  accepted: "Accepted",
  rejected: "Rejected",
  interview_scheduled: "Interview Scheduled",
  cancelled: "Cancelled",
  interviewing: "Under Review",
  hired: "Accepted",
};

export const secondaryAction = "rounded-lg border border-white/10 bg-white/5 px-3 text-zinc-100 hover:bg-white/10 focus-visible:ring-violet-400";
export const primaryAction = "rounded-lg bg-violet-600 px-3 text-white hover:bg-violet-500 focus-visible:ring-violet-400";
