import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowLeft, Camera, CircleAlert, UserRound } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore, type SafeUser } from "@/store/AuthStore";
import type { ApiEnvelope } from "./types";
import { cn } from "@/lib/utils";
import { errorMessage } from "./utils";

const fieldClass =
  "rounded-lg border-input bg-background text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none md:text-base dark:bg-background";
const photoTypes = ["image/jpeg", "image/png", "image/webp"];
const maxPhotoBytes = 5 * 1024 * 1024;

export default function EditProfile() {
  const reducedMotion = useReducedMotion();
  const user = useAuthTokenStore(state => state.user);
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [photoError, setPhotoError] = useState("");

  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.url);
  }, [photo]);

  if (!user) return <Navigate to="/login" replace />;
  const avatar = photo?.url || user.avatar;

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setPhotoError("");
    if (!file) {
      setPhoto(null);
      return;
    }
    if (!photoTypes.includes(file.type) || file.size > maxPhotoBytes || !file.size) {
      setPhotoError("Choose a JPG, PNG, or WebP image up to 5 MB.");
      event.target.value = "";
      setPhoto(null);
      return;
    }
    setPhoto({ file, url: URL.createObjectURL(file) });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const skills = Array.from(new Set(String(fields.get("skills")).split(",").map(skill => skill.trim()).filter(Boolean)));

    setSaving(true);
    setError("");
    try {
      const values = {
        name: fields.get("name"),
        headline: fields.get("headline"),
        description: fields.get("description"),
        skills,
      };
      if (photo) {
        fields.set("skills", JSON.stringify(skills));
        fields.set("avatar", photo.file);
      }
      const { data } = await axiosCall.patch<ApiEnvelope<SafeUser>>(
        "/user/profile",
        photo ? fields : values,
        photo ? { headers: { "Content-Type": "multipart/form-data" } } : undefined,
      );
      const session = useAuthTokenStore.getState();
      if (session.user?._id === data.data._id) {
        session.setUser(data.data);
        navigate("/profile", { replace: true });
      }
    } catch (failure) {
      setError(errorMessage(failure, "Could not save your profile."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.section
      className="mx-auto max-w-260 px-4 pt-6 pb-8 font-sans text-foreground sm:px-6 sm:pt-9 xl:px-8 xl:pt-12"
      initial={reducedMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      aria-labelledby="edit-profile-title"
    >
      <header className="border-b border-border pb-5 sm:pb-6">
        <Button variant="ghost" nativeButton={false} render={<Link to="/profile" />}
          className="mb-3 h-11 touch-manipulation gap-2 rounded-lg text-sm text-muted-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Back to profile
        </Button>
        <h1 id="edit-profile-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">Edit profile</h1>
      </header>

      <form onSubmit={save} className="mt-4 grid items-start gap-4 sm:mt-6 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:gap-6">
        <section aria-labelledby="profile-photo-title" className="min-w-0 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5">
          <h2 id="profile-photo-title" className="text-base font-semibold">Profile photo</h2>
          <div className="mt-4 flex items-start gap-4 lg:flex-col">
            <Avatar className="size-16 shrink-0 lg:size-24">
              {avatar && <AvatarImage src={avatar} alt="Profile photo preview" />}
              <AvatarFallback className="bg-secondary text-secondary-foreground">
                <UserRound aria-hidden="true" className="size-6 lg:size-8" />
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 max-w-full">
              <input id="profile-avatar" name="avatar" type="file" accept={photoTypes.join(",")}
                aria-describedby={photoError ? "profile-avatar-help profile-avatar-error" : "profile-avatar-help"}
                aria-invalid={photoError ? true : undefined} disabled={saving} onChange={selectPhoto} className="peer sr-only" />
              <Label htmlFor="profile-avatar"
                className="inline-flex min-h-11 cursor-pointer touch-manipulation items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
                <Camera aria-hidden="true" className="size-4 shrink-0" />
                {avatar ? "Change photo" : "Choose photo"}
              </Label>
              <p id="profile-avatar-help" className="mt-2 text-sm leading-relaxed text-muted-foreground">JPG, PNG, or WebP up to 5 MB.</p>
              {photo && <p className="mt-1 truncate text-sm" title={photo.file.name}>{photo.file.name}</p>}
              {photoError && <p id="profile-avatar-error" role="alert" className="mt-2 border-l-2 border-destructive pl-2 text-sm">{photoError}</p>}
            </div>
          </div>
        </section>

        <section aria-labelledby="profile-details-title" className="min-w-0 rounded-xl border border-border bg-card text-card-foreground">
          <div className="grid gap-5 p-4 sm:p-6">
            <h2 id="profile-details-title" className="text-base font-semibold">Profile details</h2>
            <div className="grid gap-2">
              <Label htmlFor="profile-name">Name</Label>
              <Input id="profile-name" name="name" autoComplete="name" defaultValue={user.name} minLength={3} maxLength={100} required className={cn(fieldClass, "h-11")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="profile-headline">Headline</Label>
              <Input id="profile-headline" name="headline" defaultValue={user.headline ?? ""} maxLength={120} className={cn(fieldClass, "h-11")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="profile-description">About</Label>
              <textarea id="profile-description" name="description" defaultValue={user.description ?? ""} maxLength={1000} rows={4}
                className={cn(fieldClass, "w-full resize-y border px-3 py-2 outline-none")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="profile-skills">Skills</Label>
              <Input id="profile-skills" name="skills" defaultValue={user.skills?.join(", ") ?? ""} aria-describedby="profile-skills-help" className={cn(fieldClass, "h-11")} />
              <p id="profile-skills-help" className="text-sm text-muted-foreground">Separate up to 20 skills with commas.</p>
            </div>
            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-sm wrap-anywhere">
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
                {error}
              </p>
            )}
          </div>
          <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-4 py-3 sm:px-6">
            <Button variant="ghost" nativeButton={false} render={<Link to="/profile" />}
              className="h-11 touch-manipulation scroll-mb-24 rounded-lg px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none lg:scroll-mb-0">
              Cancel
            </Button>
            <Button type="submit" disabled={saving} aria-busy={saving}
              className="h-11 touch-manipulation scroll-mb-24 rounded-lg px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none lg:scroll-mb-0">
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </footer>
        </section>
      </form>
    </motion.section>
  );
}
