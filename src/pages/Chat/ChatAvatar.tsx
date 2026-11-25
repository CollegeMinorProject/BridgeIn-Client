import { Avatar } from "@base-ui/react/avatar";
import type { Participant } from "./chatApi";

export default function ChatAvatar({ participant, online }: {
  participant: Participant;
  online?: boolean;
}) {
  return (
    <span className="relative shrink-0">
      <Avatar.Root className="grid size-10 place-items-center overflow-hidden rounded-full border border-violet-400/20 bg-violet-500/15 text-sm font-semibold text-violet-200">
        {participant.avatar && <Avatar.Image src={participant.avatar} alt="" className="size-full object-cover" />}
        <Avatar.Fallback>{participant.name.trim().slice(0, 1).toUpperCase() || "?"}</Avatar.Fallback>
      </Avatar.Root>
      {online && <span aria-label="Online" role="img" className="absolute right-0 bottom-0 size-3 rounded-full bg-emerald-500 ring-2 ring-[#12121A]" />}
    </span>
  );
}
