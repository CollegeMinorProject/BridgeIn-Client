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
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-foreground/45 dark:bg-background/75" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-60 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border border-border bg-popover font-sans text-popover-foreground shadow-2xl outline-none">
          <header className="flex items-center justify-between border-b border-border p-4">
            <Dialog.Title className="text-lg font-semibold">{mode === "followers" ? "Followers" : "Following"}</Dialog.Title>
            <Dialog.Close render={<Button type="button" aria-label="Close" variant="ghost" size="icon" className="size-11 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none" />}>
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain p-3">
            {error ? <p role="alert" className="p-2 text-sm text-foreground">{error}</p>
              : !data ? <p role="status" className="p-2 text-sm text-muted-foreground">Loading…</p>
              : !people?.some(Boolean) ? <p className="p-2 text-sm text-muted-foreground">{mode === "followers" ? "No followers yet." : "Not following anyone yet."}</p>
              : <ul>{people.map(person => person && (
                <li key={person._id}>
                  <Link to={`/profile/${person._id}`} onClick={onClose} className="flex items-center gap-3 rounded-lg p-2 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                    <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-secondary-foreground">
                      {person.avatar ? <img src={person.avatar} alt="" width={36} height={36} className="size-full object-cover" /> : getInitials(person.name)}
                    </span>
                    <span className="min-w-0 wrap-anywhere">{person.name}</span>
                  </Link>
                </li>
              ))}</ul>}
          </div>
          <footer className="flex items-center justify-between gap-2 border-t border-border p-3">
            <Button type="button" onClick={() => changePage(page - 1)} disabled={page === 1 || (!data && !error)} variant="outline" className="h-11 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">Previous</Button>
            <span aria-live="polite" className="text-xs text-muted-foreground">Page {page}</span>
            {error ? <Button type="button" onClick={() => { setError(""); setRetry(value => value + 1); }} className="h-11 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">Retry</Button>
              : <Button type="button" onClick={() => changePage(page + 1)} disabled={!data?.pagination.hasNextPage} variant="outline" className="h-11 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">Next</Button>}
          </footer>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
