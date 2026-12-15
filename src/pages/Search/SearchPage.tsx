import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SearchBar from "@/pages/Home/Components/SearchComponet";
import axiosCall from "@/lib/axiosCall";
import { cn } from "@/lib/utils";
import { useAuthTokenStore } from "@/store/AuthStore";
import { primaryAction } from "../Applications/applicationTypes";
import type { ApiEnvelope, ProfileUser, RecruiterJob } from "../Profile/types";
import { errorMessage } from "../Profile/utils";

type SearchCategory = "profile" | "job";
type ProfileMatch = Pick<ProfileUser, "_id" | "name" | "headline" | "description">;
type JobMatch = Pick<RecruiterJob, "_id" | "title" | "company_name" | "location" | "description">;

interface SearchMatches<T> {
  results: T[];
  hasNextPage: boolean;
}

interface ResultCard {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  href: string;
}

function jobCard(job: JobMatch): ResultCard {
  return {
    id: job._id,
    title: job.title,
    subtitle: [job.company_name, job.location].filter(Boolean).join(" · "),
    description: job.description,
    href: `/JobPost/${job._id}`,
  };
}

function profileCard(profile: ProfileMatch): ResultCard {
  return {
    id: profile._id,
    title: profile.name,
    subtitle: profile.headline,
    description: profile.description,
    href: `/profile/${profile._id}`,
  };
}

async function loadResults(search: string, category: SearchCategory, page: number, signal: AbortSignal) {
  const params = { searchString: search, page };
  if (category === "profile") {
    const { data } = await axiosCall.get<ApiEnvelope<SearchMatches<ProfileMatch>>>("/user/search", { params, signal });
    return { results: data.data.results.map(profileCard), hasNextPage: data.data.hasNextPage };
  }
  if (search) {
    const { data } = await axiosCall.get<ApiEnvelope<SearchMatches<JobMatch>>>("/post/jobs/search", { params, signal });
    return { results: data.data.results.map(jobCard), hasNextPage: data.data.hasNextPage };
  }
  const { data } = await axiosCall.get<ApiEnvelope<JobMatch[]>>("/post/jobs", { signal });
  return { results: data.data.map(jobCard), hasNextPage: false };
}

function SearchResults({ search, category }: {
  search: string;
  category: SearchCategory;
}) {
  const [page, setPage] = useState(1);
  const [matches, setMatches] = useState<(SearchMatches<ResultCard> & { page: number }) | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const canApply = useAuthTokenStore(state => state.user?.role === "candidate") && category === "job";
  const resultType = category === "job" ? "jobs" : "profiles";
  const loadedPage = matches?.page;
  const hasNextPage = matches?.hasNextPage;

  useEffect(() => {
    const controller = new AbortController();
    void loadResults(search, category, page, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setMatches(previous => {
        const results = new Map(previous?.results.map(card => [card.id, card]));
        for (const card of result.results) {
          if (!results.has(card.id)) results.set(card.id, card);
        }
        return { page, hasNextPage: result.hasNextPage, results: [...results.values()] };
      });
    }).catch(failure => {
      if (!controller.signal.aborted) setError(errorMessage(failure, `Could not load ${resultType}.`));
    });
    return () => controller.abort();
  }, [search, category, page, resultType, retry]);

  useEffect(() => {
    if (!hasNextPage || error || loadedPage !== page) return;

    function loadWhenNearBottom() {
      const scroll = document.scrollingElement;
      if (!scroll) return;
      const distance = scroll.scrollHeight - scroll.clientHeight;
      if (distance <= 0 || scroll.scrollTop >= distance * 0.7) {
        setPage(current => current === page ? current + 1 : current);
      }
    }

    window.addEventListener("scroll", loadWhenNearBottom, { passive: true });
    window.addEventListener("resize", loadWhenNearBottom);
    loadWhenNearBottom();
    return () => {
      window.removeEventListener("scroll", loadWhenNearBottom);
      window.removeEventListener("resize", loadWhenNearBottom);
    };
  }, [error, hasNextPage, loadedPage, page]);

  return (
    <>
      {matches?.results.length === 0 && !hasNextPage && (
        <p className="mt-4 text-sm text-muted-foreground">No matching {resultType} found.</p>
      )}
      {matches && (
        <ul className="mt-4 space-y-3">
          {matches.results.map(result => (
            <li key={result.id} className="flex min-w-0 flex-wrap items-start rounded-xl border border-border bg-card text-card-foreground transition-colors focus-within:border-ring hover:bg-accent motion-reduce:transition-none">
              <Link to={result.href} className="min-w-0 flex-1 basis-44 rounded-xl p-4 wrap-anywhere focus-visible:outline-2 focus-visible:outline-ring">
                <p className="font-medium">{result.title}</p>
                {result.subtitle && <p className="mt-1 text-xs text-muted-foreground">{result.subtitle}</p>}
                {result.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{result.description}</p>}
              </Link>
              {canApply && (
                <Link
                  to={result.href}
                  state={{ startApplication: true }}
                  aria-label={`Apply for ${result.title}`}
                  className={cn("mx-4 mb-3 inline-flex min-h-11 shrink-0 sm:mt-4 sm:ml-0 items-center text-xs font-medium focus-visible:outline-2 focus-visible:outline-ring", primaryAction)}
                >
                  Apply
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <div className="mt-4 text-sm">
          <p role="alert" className="bridgein-theme text-error-foreground">{error}</p>
          <button type="button" className="mt-2 min-h-11 rounded-sm text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring" onClick={() => {
            setError("");
            setRetry(attempt => attempt + 1);
          }}>Retry</button>
        </div>
      ) : loadedPage !== page && (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          Loading {page > 1 ? "more " : ""}{resultType}…
        </p>
      )}
    </>
  );
}

export default function SearchPage() {
  const [params] = useSearchParams();
  const search = params.get("search")?.trim() ?? "";
  const category = params.get("category") === "job" ? "job" : "profile";

  return (
    <>
      <SearchBar key={params.toString()} initialSearch={search} initialCategory={category} />
      <section className="mx-auto max-w-xl px-4 py-6 font-sans text-foreground lg:px-0">
        <h1 className="text-2xl font-semibold">
          {category === "job" ? "Job search" : "Profile search"}
        </h1>
        {search && <p className="mt-2 break-words text-sm text-muted-foreground">Search for <span className="text-foreground">“{search}”</span></p>}
        {category === "job" || search ? (
          <SearchResults key={`${category}:${search}`} search={search} category={category} />
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Enter a search term to get started.</p>
        )}
      </section>
    </>
  );
}
