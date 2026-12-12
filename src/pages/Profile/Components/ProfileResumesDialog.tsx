import { Dialog } from "@base-ui/react/dialog";
import { FileText, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import axiosCall from "@/lib/axiosCall";
import type { ApiEnvelope } from "../types";
import { errorMessage } from "../utils";

type Resume = { _id: string; name: string; uploadedAt?: string };
type ResumeList = { resumes: Resume[]; limit: number };
const endpoint = "/api/v1/resume";
const secondary = "min-h-11 rounded-lg border border-border bg-muted px-3 text-foreground hover:bg-accent focus-visible:ring-ring";
const primary = "min-h-11 rounded-lg bg-primary px-3 text-primary-foreground hover:bg-primary/85 focus-visible:ring-ring";
const inputClass = "h-9 rounded-lg border-border bg-muted text-foreground focus-visible:ring-ring";

export default function ProfileResumesDialog({ onClose }: { onClose: () => void }) {
  const [data, setData] = useState<ResumeList | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [limitReached, setLimitReached] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void axiosCall.get<ApiEnvelope<ResumeList>>(endpoint, { signal: controller.signal }).then(response => {
      if (!controller.signal.aborted) {
        setData(response.data.data);
        setLimitReached(false);
      }
    }).catch(failure => {
      if (!controller.signal.aborted) setError(errorMessage(failure, "Could not load your resumes."));
    });
    return () => controller.abort();
  }, [retry]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const file = fields.get("resume");
    if (!(file instanceof File) || !/\.pdf$/i.test(file.name) || (file.type && file.type !== "application/pdf")) {
      setError("Choose a PDF resume.");
      return;
    }
    if (!file.size || file.size > 1024 * 1024) {
      setError("The resume must be 1 MB or smaller.");
      return;
    }
    if (!file.type) fields.set("resume", new Blob([file], { type: "application/pdf" }), file.name);
    setBusy(true);
    setError("");
    try {
      const response = await axiosCall.post<ApiEnvelope<Resume>>(endpoint, fields, { headers: { "Content-Type": "multipart/form-data" } });
      setData(current => current && { ...current, resumes: [response.data.data, ...current.resumes] });
      setAdding(false);
    } catch (failure) {
      const message = errorMessage(failure, "Could not upload your resume.");
      if (message === "Max resume limit reached.") {
        setLimitReached(true);
        setAdding(false);
        setRetry(value => value + 1);
      } else setError(message);
    } finally {
      setBusy(false);
    }
  }

  async function rename(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    if (busy) return;
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    if (!name) {
      setError("Enter a resume name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await axiosCall.patch<ApiEnvelope<Resume>>(`${endpoint}/${id}`, { name });
      setData(current => current && { ...current, resumes: current.resumes.map(item => item._id === id ? response.data.data : item) });
      setEditing(null);
    } catch (failure) {
      setError(errorMessage(failure, "Could not rename the resume."));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await axiosCall.delete(`${endpoint}/${id}`);
      setData(current => current && { ...current, resumes: current.resumes.filter(item => item._id !== id) });
      setLimitReached(false);
      setConfirmDelete(null);
      setEditing(null);
    } catch (failure) {
      setError(errorMessage(failure, "Could not delete the resume."));
    } finally {
      setBusy(false);
    }
  }

  const full = limitReached || (data !== null && data.resumes.length >= data.limit);

  return (
    <Dialog.Root open onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-foreground/45 dark:bg-background/75" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-60 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-popover font-sans text-popover-foreground shadow-2xl outline-none">
          <header className="flex items-center justify-between border-b border-border p-4">
            <div>
              <Dialog.Title className="text-lg font-semibold">Your Resumes</Dialog.Title>
              {data && <Dialog.Description className="text-xs text-muted-foreground">{data.resumes.length} of {data.limit} resumes</Dialog.Description>}
            </div>
            <Dialog.Close render={<Button type="button" variant="ghost" disabled={busy} className={secondary} aria-label="Close" />}><X aria-hidden="true" /></Dialog.Close>
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain p-4">
            {!data && !error && <p role="status" className="text-sm text-muted-foreground">Loading resumes…</p>}
            {data?.resumes.length === 0 && <p className="text-sm text-muted-foreground">You haven’t added a resume yet.</p>}
            <ul className="space-y-2">
              {data?.resumes.map(item => (
                <li key={item._id} className="rounded-lg border border-border bg-muted p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileText className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium" title={item.name}>{item.name}</p>
                      {item.uploadedAt && <time dateTime={item.uploadedAt} className="text-xs text-muted-foreground">{new Date(item.uploadedAt).toLocaleDateString()}</time>}
                    </div>
                    <Link to={`/profile/resumes/${encodeURIComponent(item._id)}`} target="_blank" rel="noopener noreferrer"
                      aria-label={`Open PDF for ${item.name} (opens in a new tab)`}
                      className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
                      Open PDF
                    </Link>
                    <Button type="button" disabled={busy} aria-expanded={editing === item._id} onClick={() => {
                      setEditing(editing === item._id ? null : item._id);
                      setConfirmDelete(null);
                      setError("");
                    }} className={secondary}><Pencil aria-hidden="true" /> Edit Resume</Button>
                  </div>
                  {editing === item._id && (
                    <form onSubmit={event => void rename(event, item._id)} className="mt-3 space-y-2">
                      <Label htmlFor={`resume-name-${item._id}`}>Resume name</Label>
                      <Input id={`resume-name-${item._id}`} name="name" defaultValue={item.name} required maxLength={100} disabled={busy} className={inputClass} />
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" disabled={busy} className={primary}>Save Name</Button>
                        <Button type="button" disabled={busy} onClick={() => setConfirmDelete(item._id)} className="min-h-11 rounded-lg bg-destructive/10 px-3 text-foreground hover:bg-destructive/15">
                          <Trash2 aria-hidden="true" /> Delete Resume
                        </Button>
                      </div>
                      {confirmDelete === item._id && (
                        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/40 p-2 text-xs text-foreground">
                          <p className="grow">Permanently delete {item.name}?</p>
                          <Button type="button" disabled={busy} onClick={() => setConfirmDelete(null)} className={secondary}>Keep Resume</Button>
                          <Button type="button" disabled={busy} onClick={() => void remove(item._id)} className="min-h-11 rounded-lg bg-destructive px-3 text-destructive-foreground hover:bg-destructive/85">Delete</Button>
                        </div>
                      )}
                    </form>
                  )}
                </li>
              ))}
            </ul>
            {error && !data && <Button type="button" className={secondary} onClick={() => { setError(""); setRetry(value => value + 1); }}>Try Again</Button>}
          </div>
          {error && <p role="alert" className="border-t border-border px-4 py-2 text-sm text-foreground">{error}</p>}
          {data && (
            <footer className="border-t border-border p-4">
              {full ? <p role="status" className="text-sm text-secondary-foreground">Max resume limit reached.</p>
                : adding ? (
                  <form onSubmit={upload} className="space-y-2">
                    <Label htmlFor="resume-pdf">Resume PDF</Label>
                    <Input id="resume-pdf" name="resume" type="file" accept=".pdf,application/pdf" required disabled={busy} className={inputClass} />
                    <p className="text-xs text-muted-foreground">PDF only, up to 1 MB.</p>
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" disabled={busy} className={primary}>{busy ? "Working…" : "Upload Resume"}</Button>
                      <Button type="button" disabled={busy} onClick={() => { setAdding(false); setError(""); }} className={secondary}>Cancel</Button>
                    </div>
                  </form>
                ) : <Button type="button" disabled={busy} onClick={() => { setAdding(true); setError(""); }} className={primary}><Plus aria-hidden="true" /> Add More Resumes</Button>}
            </footer>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
