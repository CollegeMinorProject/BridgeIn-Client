import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import axiosCall from "@/lib/axiosCall";
import { Send, X } from "lucide-react";
import type { ProfileDialogMode } from "../types";
import { errorMessage } from "../utils";
import GlassCard from "./GlassCard";

interface ProfileActionDialogProps {
  mode: ProfileDialogMode;
  receiverId?: string;
  receiverName?: string;
  onClose: () => void;
  onSuccess: (mode: ProfileDialogMode) => void;
}

const JOB_TYPES = ["full-time", "part-time", "contract", "internship"] as const;

const fieldClass =
  "h-10 rounded-lg border-white/10 bg-white/5 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:border-violet-500/50 focus-visible:ring-violet-500/30";
const labelClass = "text-sm font-medium text-zinc-300";

function dialogTitle(mode: ProfileDialogMode): string {
  if (mode === "post") return "Add Post";
  if (mode === "job") return "Add Job Post";
  return "Send Message";
}

export default function ProfileActionDialog({
  mode,
  receiverId,
  receiverName,
  onClose,
  onSuccess,
}: ProfileActionDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState<string>(JOB_TYPES[0]);
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [skills, setSkills] = useState("");
  const [image, setImage] = useState<File | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      if (mode === "message") {
        if (!receiverId) throw new Error("No recipient was selected.");
        if (!text.trim()) throw new Error("Write a message first.");
        await axiosCall.post("/message/send", { receiverId, text: text.trim() });
        toast.success("Message sent");
      } else if (mode === "post") {
        const formData = new FormData();
        formData.append("text", text.trim());
        if (image) formData.append("photo", image);
        await axiosCall.post("/post/create", formData);
        toast.success("Post created");
      } else {
        await axiosCall.post("/post/jobs", {
          title: title.trim(),
          company_name: companyName.trim(),
          location: location.trim(),
          job_type: jobType,
          description: description.trim(),
          requirements: requirements.trim(),
          skills_required: skills.split(",").map(item => item.trim()).filter(Boolean),
        });
        toast.success("Job post created");
      }

      onSuccess(mode);
    } catch (requestError) {
      const message = errorMessage(requestError, "Request failed. Please try again.");
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
      >
        <GlassCard className="max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h2
                  id="profile-dialog-title"
                  className="text-2xl font-semibold text-zinc-100"
                >
                  {dialogTitle(mode)}
                </h2>
                {mode === "message" && receiverName && (
                  <p className="mt-1 text-sm text-zinc-400">To {receiverName}</p>
                )}
              </div>
              <Button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="size-8 rounded-lg border border-white/10 bg-white/5 text-zinc-400 hover:border-white/20 hover:bg-white/[0.08] hover:text-zinc-100"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            {mode === "message" && (
              <div className="space-y-2">
                <Label htmlFor="profile-message-text" className={labelClass}>
                  Message
                </Label>
                <textarea
                  id="profile-message-text"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  rows={4}
                  required
                  placeholder="Write your message…"
                  className="w-full rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:border-violet-500/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-violet-500/30"
                />
              </div>
            )}

            {mode === "post" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="profile-post-text" className={labelClass}>
                    What would you like to share?
                  </Label>
                  <textarea
                    id="profile-post-text"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    rows={4}
                    maxLength={300}
                    required
                    placeholder="Write a post…"
                    className="w-full rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:border-violet-500/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-violet-500/30"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-post-image" className={labelClass}>
                    Image (optional)
                  </Label>
                  <Input
                    id="profile-post-image"
                    type="file"
                    accept="image/*"
                    onChange={(event) => setImage(event.target.files?.[0] ?? null)}
                    className={`${fieldClass} file:text-zinc-300`}
                  />
                </div>
              </>
            )}

            {mode === "job" && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="profile-job-title" className={labelClass}>
                      Job title
                    </Label>
                    <Input
                      id="profile-job-title"
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      required
                      maxLength={150}
                      placeholder="Senior Frontend Engineer"
                      className={fieldClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-job-company" className={labelClass}>
                      Company
                    </Label>
                    <Input
                      id="profile-job-company"
                      value={companyName}
                      onChange={(event) => setCompanyName(event.target.value)}
                      required
                      maxLength={100}
                      placeholder="BridgeIn"
                      className={fieldClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-job-location" className={labelClass}>
                      Location
                    </Label>
                    <Input
                      id="profile-job-location"
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      required
                      maxLength={100}
                      placeholder="Remote"
                      className={fieldClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-job-type" className={labelClass}>
                      Job type
                    </Label>
                    <select
                      id="profile-job-type"
                      value={jobType}
                      onChange={(event) => setJobType(event.target.value)}
                      className={`${fieldClass} w-full px-3 scheme-dark`}
                    >
                      {JOB_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type[0].toUpperCase() + type.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-job-description" className={labelClass}>
                    Description
                  </Label>
                  <textarea
                    id="profile-job-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={4}
                    required
                    placeholder="Describe the role…"
                    className="w-full rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:border-violet-500/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-violet-500/30"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-job-requirements" className={labelClass}>
                    Requirements
                  </Label>
                  <Input
                    id="profile-job-requirements"
                    value={requirements}
                    onChange={(event) => setRequirements(event.target.value)}
                    required
                    placeholder="React, TypeScript, Communication"
                    className={fieldClass}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-job-skills" className={labelClass}>
                    Required skills (optional)
                  </Label>
                  <Input id="profile-job-skills" value={skills} onChange={event => setSkills(event.target.value)}
                    placeholder="Separate skills with commas" className={fieldClass} />
                </div>
              </>
            )}

            {error && (
              <p className="text-sm text-red-400" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3 border-t border-white/10 pt-4">
              <Button
                type="button"
                onClick={onClose}
                className="h-10 rounded-lg border border-white/10 bg-white/5 px-4 text-sm font-medium text-zinc-300 hover:border-white/20 hover:bg-white/[0.08]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="h-10 rounded-lg bg-violet-600 px-4 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-50"
              >
                <Send className="size-4" aria-hidden="true" />
                {submitting ? "Working…" : mode === "message" ? "Send Message" : "Publish"}
              </Button>
            </div>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
