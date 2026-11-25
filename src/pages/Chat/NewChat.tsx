import { Dialog } from "@base-ui/react/dialog";
import { Plus, Search, X } from "lucide-react";
import { useState } from "react";
import type { Socket } from "socket.io-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ChatAvatar from "./ChatAvatar";
import { chatRequest, type Participant } from "./chatApi";

export default function NewChat({ socket, onSelect }: {
  socket: Socket | null;
  onSelect: (participant: Participant) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<Participant[] | null>(null);
  const [error, setError] = useState("");
  const filtered = users?.filter(user => user.name.toLowerCase().includes(query.trim().toLowerCase()));

  async function openDialog(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) return;
    setQuery("");
    setUsers(null);
    setError("");
    try {
      setUsers(await chatRequest<Participant[]>(socket, "get_followed_users"));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not load followed profiles.");
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={openDialog}>
      <Dialog.Trigger render={<Button aria-label="New chat" size="icon" className="size-9 rounded-lg border-violet-400/25 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25" />}>
        <Plus aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-black/65 backdrop-blur-sm" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-60 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/10 bg-[#12121A] p-5 font-sans text-zinc-100 shadow-2xl outline-none">
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="text-lg font-semibold">New chat</Dialog.Title>
            <Dialog.Close render={<Button aria-label="Close" size="icon" variant="ghost" className="rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white" />}>
              <X aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mt-1 text-sm text-zinc-400">Choose someone you follow.</Dialog.Description>
          <div className="relative mt-4">
            <Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
            <Input type="search" aria-label="Search followed profiles" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search followed profiles…" className="h-10 rounded-lg border-white/10 bg-white/5 pl-9 text-zinc-100 focus-visible:ring-violet-400" />
          </div>
          <div className="mt-3 max-h-64 overflow-y-auto">
            {error ? <p role="alert" className="py-3 text-sm text-red-300">{error}</p> :
              !filtered ? <div role="status" className="my-2 h-12 animate-pulse rounded-lg bg-white/5"><span className="sr-only">Loading profiles</span></div> :
              !filtered.length ? <p className="py-3 text-sm text-zinc-400">No matching profiles.</p> :
              filtered.map(user => (
                <button key={user.id} type="button" onClick={() => { onSelect(user); setOpen(false); }} className="flex w-full items-center gap-3 rounded-lg p-2 text-left text-sm hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-violet-400">
                  <ChatAvatar participant={user} />
                  <span className="truncate">{user.name}</span>
                </button>
              ))}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
