import { Select } from "@base-ui/react/select";
import { Briefcase, Check, ChevronDown, Search, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

const categories = [
  { value: "profile", label: "Profile", icon: UserRound },
  { value: "job", label: "Job", icon: Briefcase },
];

export default function SearchBar({
  initialSearch = "",
  initialCategory = "profile",
}: {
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
    <div className="sticky top-0 z-40 flex justify-center px-4 pt-4 pb-3 lg:px-8 lg:pt-6">
      <form
        role="search"
        onSubmit={handleSubmit}
        className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 font-sans shadow-2xl shadow-black/40 backdrop-blur-xl transition-colors focus-within:border-violet-400/40 sm:gap-3 sm:px-4 lg:max-w-xl"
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
            className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-violet-400 data-popup-open:border-violet-400/40 data-popup-open:text-violet-200 sm:px-3"
          >
            <Select.Value />
            <Select.Icon className="text-zinc-400">
              <ChevronDown aria-hidden="true" className="size-3.5" />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner align="start" sideOffset={8} alignItemWithTrigger={false} className="z-60">
              <Select.Popup className="min-w-36 rounded-xl border border-white/10 bg-[#12121A] p-1.5 font-sans text-sm text-zinc-200 shadow-2xl shadow-black/60 outline-none">
                {categories.map(({ value, label, icon: Icon }) => (
                  <Select.Item
                    key={value}
                    value={value}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 outline-none data-highlighted:bg-white/10 data-selected:text-violet-200"
                  >
                    <Icon aria-hidden="true" className="size-4 text-violet-300" />
                    <Select.ItemText>{label}</Select.ItemText>
                    <Select.ItemIndicator className="ml-auto">
                      <Check aria-hidden="true" className="size-4 text-violet-300" />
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
          aria-label={searchLabel}
          placeholder={`${searchLabel}…`}
          maxLength={200}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-base text-zinc-100 outline-none placeholder:text-zinc-500"
        />
        <button
          type="submit"
          aria-label="Search"
          disabled={!search.trim()}
          className="flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-violet-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Search aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">Search</span>
        </button>
      </form>
    </div>
  );
}
