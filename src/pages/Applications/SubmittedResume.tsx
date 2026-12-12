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
    <main className="flex h-dvh flex-col bg-[#0A0A0F] p-3 font-sans text-zinc-100">
      <header className="flex items-center justify-between gap-3 p-2">
        <h1 className="font-semibold">{title}</h1>
        {url && <a href={url} download={ownResume ? "resume.pdf" : "submitted-resume.pdf"} className="text-sm text-violet-300 underline">Download PDF</a>}
      </header>
      {error ? <p role="alert" className="p-2 text-red-300">{error}</p>
        : url ? <iframe title={`${title} PDF`} src={url} className="min-h-0 flex-1 rounded-lg border border-white/10" />
        : <p role="status" className="p-2 text-zinc-400">Loading resume…</p>}
    </main>
  );
}
