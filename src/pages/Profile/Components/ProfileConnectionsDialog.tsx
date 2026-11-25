import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import axiosCall from "@/lib/axiosCall";
import { errorMessage, getInitials } from "../utils";
import type { ApiEnvelope } from "../types";

type Person = { _id: string; name: string; avatar?: string };
type ConnectionPage = {
  followers?: { _id: string; followed_by: Person | null }[];
  following?: { _id: string; main_id: Person | null }[];
  pagination: { hasNextPage: boolean };
};

export default function ProfileConnectionsDialog({ userId, mode, onClose }: {
  userId: string;
  mode: "followers" | "following";
  onClose: () => void;
}) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ConnectionPage | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void axiosCall.get<ApiEnvelope<ConnectionPage>>(`/follower/${encodeURIComponent(userId)}/${mode}`, {
      params: { page, limit: 15 },
      signal: controller.signal,
    }).then(response => {
      if (!controller.signal.aborted) setData(response.data.data);
    }).catch(failure => {
      if (!controller.signal.aborted) setError(errorMessage(failure, "Could not load this list."));
    });
    return () => controller.abort();
  }, [mode, page, retry, userId]);

  function changePage(nextPage: number) {
    setData(null);
    setError("");
    setPage(nextPage);
  }

  const people = mode === "followers"
    ? data?.followers?.map(entry => entry.followed_by)
    : data?.following?.map(entry => entry.main_id);

  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-black/70 backdrop-blur-sm" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-60 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border border-white/10 bg-[#12121A] font-sans text-zinc-100 shadow-2xl outline-none">
          <header className="flex items-center justify-between border-b border-white/10 p-4">
            <Dialog.Title className="text-lg font-semibold">{mode === "followers" ? "Followers" : "Following"}</Dialog.Title>
            <Dialog.Close render={<Button type="button" aria-label="Close" variant="ghost" className="rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white" />}>
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </header>
          <div className="min-h-0 overflow-y-auto p-3">
            {error ? <p role="alert" className="p-2 text-sm text-red-300">{error}</p>
              : !data ? <p role="status" className="p-2 text-sm text-zinc-400">Loading…</p>
              : !people?.some(Boolean) ? <p className="p-2 text-sm text-zinc-400">{mode === "followers" ? "No followers yet." : "Not following anyone yet."}</p>
              : <ul>{people.map(person => person && (
                <li key={person._id}>
                  <Link to={`/profile/${person._id}`} onClick={onClose} className="flex items-center gap-3 rounded-lg p-2 text-sm hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-violet-400">
                    <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-violet-500/15 text-violet-200">
                      {person.avatar ? <img src={person.avatar} alt="" className="size-full object-cover" /> : getInitials(person.name)}
                    </span>
                    {person.name}
                  </Link>
                </li>
              ))}</ul>}
          </div>
          <footer className="flex items-center justify-between gap-2 border-t border-white/10 p-3">
            <Button type="button" onClick={() => changePage(page - 1)} disabled={page === 1 || (!data && !error)} className="rounded-lg bg-white/5 text-zinc-200 hover:bg-white/10">Previous</Button>
            <span aria-live="polite" className="text-xs text-zinc-400">Page {page}</span>
            {error ? <Button type="button" onClick={() => { setError(""); setRetry(value => value + 1); }} className="rounded-lg bg-violet-500/15 text-violet-200 hover:bg-violet-500/25">Retry</Button>
              : <Button type="button" onClick={() => changePage(page + 1)} disabled={!data?.pagination.hasNextPage} className="rounded-lg bg-white/5 text-zinc-200 hover:bg-white/10">Next</Button>}
          </footer>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
