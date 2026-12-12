import { Avatar } from "@base-ui/react/avatar";
import type { Participant } from "./chatApi";

export default function ChatAvatar({ participant, online }: {
  participant: Participant;
  online?: boolean;
}) {
  return (
    <span className="relative shrink-0 [--chat-avatar-ring:var(--card)]">
      <Avatar.Root className="grid size-10 place-items-center overflow-hidden rounded-full border border-border bg-secondary text-sm font-semibold text-secondary-foreground">
        {participant.avatar && <Avatar.Image src={participant.avatar} alt="" className="size-full object-cover" />}
        <Avatar.Fallback>{participant.name.trim().slice(0, 1).toUpperCase() || "?"}</Avatar.Fallback>
      </Avatar.Root>
      {online && <span aria-label="Online" role="img" className="absolute right-0 bottom-0 size-3 rounded-full bridgein-theme bg-success-foreground ring-2 ring-(--chat-avatar-ring)" />}
    </span>
  );
}
