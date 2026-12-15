import { Select } from "@base-ui/react/select";
import { Briefcase, Check, ChevronDown, Search, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

const categories = [
  { value: "profile", label: "Profile", icon: UserRound },
  { value: "job", label: "Job", icon: Briefcase },
];

export default function SearchBar({
  home = false,
  initialSearch = "",
  initialCategory = "profile",
}: {
  home?: boolean;
  initialSearch?: string;
  initialCategory?: "profile" | "job";
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const searchLabel = category === "job" ? "Search jobs" : "Search profiles";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = search.trim();
    if (!text) return;

    const params = new URLSearchParams({ search: text, category });
    navigate(`/search?${params}`);
  }

  return (
    <div className={home ? undefined : "sticky top-0 z-40 flex justify-center px-4 pt-4 pb-3 lg:px-8 lg:pt-6"}>
      <form
        role="search"
        aria-label="Search BridgeIn"
        onSubmit={handleSubmit}
        className={cn("flex w-full items-center gap-2 rounded-xl border border-border bg-card p-2 font-sans sm:gap-3 xl:gap-2", !home && "max-w-xl")}
      >
        <Select.Root
          items={categories}
          value={category}
          onValueChange={(value) => {
            if (value === "profile" || value === "job") setCategory(value);
          }}
        >
          <Select.Trigger
            type="button"
            aria-label="Search category"
            className="flex h-11 shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-border px-2 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring data-popup-open:bg-accent motion-reduce:transition-none"
          >
            <Select.Value />
            <Select.Icon className="text-muted-foreground">
              <ChevronDown aria-hidden="true" className="size-3.5" />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner align="start" sideOffset={8} alignItemWithTrigger={false} className="z-60">
              <Select.Popup className="min-w-36 rounded-xl border border-border bg-popover p-1.5 font-sans text-sm text-popover-foreground shadow-lg outline-none">
                {categories.map(({ value, label, icon: Icon }) => (
                  <Select.Item
                    key={value}
                    value={value}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2.5 outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-selected:font-semibold"
                  >
                    <Icon aria-hidden="true" className="size-4 text-primary" />
                    <Select.ItemText>{label}</Select.ItemText>
                    <Select.ItemIndicator className="ml-auto">
                      <Check aria-hidden="true" className="size-4 text-primary" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>

        <input
          type="search"
          name="search"
          autoComplete="off"
          aria-label={searchLabel}
          placeholder={`${searchLabel}…`}
          maxLength={200}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-11 min-w-0 flex-1 rounded-md bg-transparent px-1 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="submit"
          aria-label="Search"
          disabled={!search.trim()}
          className={cn("flex size-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none sm:w-auto sm:px-3", home && "xl:size-11 xl:px-0")}
        >
          <Search aria-hidden="true" className="size-4" />
          <span className={home ? "hidden sm:inline xl:hidden" : "hidden sm:inline"}>Search</span>
        </button>
      </form>
    </div>
  );
}
