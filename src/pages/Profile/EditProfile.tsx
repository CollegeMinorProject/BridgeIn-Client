import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowLeft, Camera, UserRound } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore, type SafeUser } from "@/store/AuthStore";
import type { ApiEnvelope } from "./types";
import { errorMessage } from "./utils";

const fieldClass = "rounded-lg border-white/10 bg-white/5 text-zinc-100 focus-visible:ring-violet-400";
const photoTypes = ["image/jpeg", "image/png", "image/webp"];
const maxPhotoBytes = 5 * 1024 * 1024;

export default function EditProfile() {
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
    <section className="mx-auto max-w-5xl px-4 py-5 font-sans text-zinc-100 sm:px-6 sm:py-8">
      <Link to="/profile" className="mb-4 inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-zinc-400 hover:bg-white/8 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-violet-400">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to profile
      </Link>
      <h1 className="mb-5 text-2xl font-semibold tracking-tight sm:text-3xl">Edit profile</h1>

      <form onSubmit={save} className="grid items-start gap-4 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <section aria-labelledby="profile-photo-title" className="min-w-0 rounded-xl border border-white/10 bg-white/5 p-4 sm:p-5">
          <h2 id="profile-photo-title" className="mb-4 text-sm font-semibold">Profile photo</h2>
          <div className="flex flex-wrap items-center gap-4 lg:flex-col lg:items-start">
            <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border border-violet-400/25 bg-violet-500/15 text-violet-200">
              {avatar ? <img src={avatar} alt="Profile photo preview" className="size-full object-cover" /> : <UserRound aria-hidden="true" className="size-7" />}
            </div>
            <div className="min-w-0">
              <input id="profile-avatar" name="avatar" type="file" accept={photoTypes.join(",")}
                aria-describedby="profile-avatar-help" disabled={saving} onChange={selectPhoto} className="peer sr-only" />
              <Label htmlFor="profile-avatar" className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-violet-400/25 bg-violet-500/15 px-3 py-2 text-violet-200 hover:bg-violet-500/25 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet-400 peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
                <Camera aria-hidden="true" className="size-4" />
                {user.avatar ? "Change photo" : "Choose photo"}
              </Label>
              <p id="profile-avatar-help" className="mt-2 text-xs text-zinc-400">JPG, PNG, or WebP up to 5 MB.</p>
              {photo && <p className="mt-1 max-w-44 truncate text-xs text-violet-200" title={photo.file.name}>{photo.file.name}</p>}
              {photoError && <p role="alert" className="mt-2 text-xs text-red-200">{photoError}</p>}
            </div>
          </div>
        </section>

        <section aria-labelledby="profile-details-title" className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/5">
          <div className="space-y-5 p-4 sm:p-6">
            <h2 id="profile-details-title" className="text-base font-semibold">Profile details</h2>
            <div className="space-y-2">
              <Label htmlFor="profile-name">Name</Label>
              <Input id="profile-name" name="name" defaultValue={user.name} minLength={3} maxLength={100} required className={fieldClass} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-headline">Headline</Label>
              <Input id="profile-headline" name="headline" defaultValue={user.headline ?? ""} maxLength={120} className={fieldClass} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-description">About</Label>
              <textarea id="profile-description" name="description" defaultValue={user.description ?? ""} maxLength={1000} rows={4}
                className={`w-full resize-y border px-3 py-2 text-sm focus-visible:ring-2 ${fieldClass}`} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-skills">Skills</Label>
              <Input id="profile-skills" name="skills" defaultValue={user.skills?.join(", ") ?? ""} aria-describedby="profile-skills-help" className={fieldClass} />
              <p id="profile-skills-help" className="text-xs text-zinc-400">Separate up to 20 skills with commas.</p>
            </div>
            {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>}
          </div>
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 bg-black/10 px-4 py-3 sm:px-6">
            <Link to="/profile" className="rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-violet-400">Cancel</Link>
            <Button type="submit" disabled={saving} className="h-10 rounded-lg bg-violet-600 px-4 text-white hover:bg-violet-500 focus-visible:ring-violet-400">
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </footer>
        </section>
      </form>
    </section>
  );
}
