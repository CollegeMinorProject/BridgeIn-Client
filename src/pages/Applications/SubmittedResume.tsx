import { Download, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import axiosCall from "@/lib/axiosCall";
import { useAuthTokenStore } from "@/store/AuthStore";

export default function SubmittedResume({ ownResume = false }: { ownResume?: boolean }) {
  const { id } = useParams();
  const role = useAuthTokenStore(state => state.user?.role);
  const allowed = ownResume || role === "recruiter" || role === "employer";
  const title = ownResume ? "Resume" : "Submitted Resume";
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!allowed || !id) return;
    const controller = new AbortController();
    let objectUrl: string | undefined;
    const path = ownResume ? `/api/v1/resume/${encodeURIComponent(id)}/pdf` : `/api/applications/${encodeURIComponent(id)}/resume`;
    void axiosCall.get<Blob>(path, {
      signal: controller.signal, responseType: "blob",
    }).then(response => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(response.data);
      setUrl(objectUrl);
    }).catch(() => {
      if (!controller.signal.aborted) setError(ownResume ? "Could not open this resume." : "Could not open this submitted resume.");
    });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [allowed, id, ownResume]);

  if (!allowed || !id) return <Navigate to="/" replace />;
  return (
    <main className="flex h-dvh flex-col gap-3 bg-background p-3 sm:p-5 font-sans text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <h1 className="text-lg font-semibold sm:text-xl">{title}</h1>
        {url && <Button nativeButton={false} variant="outline" className="min-h-11 rounded-lg px-4"
          render={<a href={url} download={ownResume ? "resume.pdf" : "submitted-resume.pdf"} />}>
          <Download aria-hidden="true" /> Download PDF
        </Button>}
      </header>
      {error ? <p role="alert" className="bridgein-theme rounded-xl bg-error p-4 text-sm text-error-foreground">{error}</p>
        : url ? <iframe title={`${title} PDF`} src={url} className="min-h-0 flex-1 rounded-xl border border-border bg-card" />
        : <p role="status" className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-card text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> Loading resume…
          </p>}
    </main>
  );
}
