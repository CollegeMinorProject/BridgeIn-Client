import { Dialog } from "@base-ui/react/dialog";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import axiosCall from "@/lib/axiosCall";
import { Send, X } from "lucide-react";
import type { ProfileDialogMode } from "../types";
import { errorMessage } from "../utils";

interface ProfileActionDialogProps {
  mode: ProfileDialogMode;
  receiverId?: string;
  receiverName?: string;
  onClose: () => void;
  onSuccess: (mode: ProfileDialogMode) => void;
}

const JOB_TYPES = ["full-time", "part-time", "contract", "internship"] as const;

const fieldClass =
  "h-11 rounded-lg border-input bg-background text-base text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring md:text-base dark:bg-background";
const labelClass = "text-sm font-medium text-foreground";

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
        await axiosCall.post("/post/create", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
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
    <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-foreground/45 dark:bg-background/75" />
        <Dialog.Viewport className="fixed inset-0 z-60 flex items-center justify-center p-4 sm:p-6">
          <Dialog.Popup className="max-h-[85dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-xl border border-border bg-popover p-4 font-sans text-popover-foreground shadow-2xl sm:p-6">
            <form onSubmit={handleSubmit} className="grid gap-5">
              <header className="flex items-start justify-between gap-4 border-b border-border pb-3">
                <div className="min-w-0">
                  <Dialog.Title className="text-xl font-semibold tracking-tight">{dialogTitle(mode)}</Dialog.Title>
                  {mode === "message" && receiverName && (
                    <Dialog.Description className="mt-1 text-sm wrap-anywhere text-muted-foreground">To {receiverName}</Dialog.Description>
                  )}
                </div>
                <Dialog.Close render={<Button type="button" variant="ghost" size="icon" aria-label="Close dialog"
                  className="size-11 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none" />}>
                  <X aria-hidden="true" />
                </Dialog.Close>
              </header>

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
                    className="w-full rounded-lg border border-border bg-background p-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
                      className="w-full rounded-lg border border-border bg-background p-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
                      className={`${fieldClass} file:text-foreground`}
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
                        className={`${fieldClass} w-full px-3`}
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
                      className="w-full rounded-lg border border-border bg-background p-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
                <p className="rounded-lg bg-muted p-3 text-sm text-foreground" role="alert">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
                <Button
                  type="button"
                  onClick={onClose}
                  variant="outline"
                  className="h-11 rounded-lg px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-11 rounded-lg px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
                >
                  <Send className="size-4" aria-hidden="true" />
                  {submitting ? "Working…" : mode === "message" ? "Send Message" : "Publish"}
                </Button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
