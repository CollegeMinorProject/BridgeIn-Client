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

export const secondaryAction = "min-h-11 rounded-lg border-border bg-background px-4 text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";
export const primaryAction = "min-h-11 rounded-lg bg-primary px-4 text-primary-foreground hover:bg-primary/80 focus-visible:ring-2 focus-visible:ring-ring";
