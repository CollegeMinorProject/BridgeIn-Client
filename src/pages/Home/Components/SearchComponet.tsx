// components/SearchComponet.tsx
import { Search } from "lucide-react";

export default function SearchBar() {
  return (
    <div className="sticky top-0 z-40 flex justify-center px-4 pt-4 pb-3 lg:pl-28 lg:pr-8 lg:pt-6">
      <div
        className={[
          "flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/5",
          "px-4 py-2.5 backdrop-blur-xl shadow-2xl shadow-black/40",
          "transition-all duration-300 focus-within:border-violet-400/40 focus-within:bg-white/[0.08]",
          "lg:max-w-xl lg:px-5 lg:py-3",
        ].join(" ")}
      >
        <Search className="size-5 shrink-0 text-zinc-400" strokeWidth={1.75} />
        <input
          type="text"
          placeholder="Search people, posts, jobs..."
          className="w-full bg-transparent text-base text-zinc-100 placeholder:text-zinc-500 outline-none"
        />
      </div>
    </div>
  );
}
