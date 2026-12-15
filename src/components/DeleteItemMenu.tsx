import { Menu } from "@base-ui/react/menu";
import { EllipsisVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DeleteItemMenuProps {
  item: "post" | "comment";
  deleting: boolean;
  onDelete: () => void;
}

export default function DeleteItemMenu({ item, deleting, onDelete }: DeleteItemMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        render={<Button type="button" variant="ghost" size="icon" className="size-11 rounded-lg" />}
        disabled={deleting}
        aria-label={deleting ? `Deleting ${item}` : `${item} options`}
      >
        <EllipsisVertical aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} className="z-70">
          <Menu.Popup className="min-w-36 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md">
            <Menu.Item
              onClick={() => onDelete()}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm font-medium text-destructive outline-none data-highlighted:bg-accent"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete {item}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
