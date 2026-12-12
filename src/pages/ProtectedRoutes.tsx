import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuthhook";
import { useAuthTokenStore } from "@/store/AuthStore";

export default function ProtectedRoutes() {
  const authenticated = useAuthTokenStore(state =>
    state.isLogIn && Boolean(state.user && state.accessToken),
  );
  const { StartFunction } = useAuth();
  const [checked, setChecked] = useState(authenticated);

  useEffect(() => {
    const session = useAuthTokenStore.getState();
    if (session.isLogIn && session.user && session.accessToken) return;

    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      void StartFunction().finally(() => {
        if (active) setChecked(true);
      });
    });
    return () => { active = false; };
  }, [StartFunction]);

  if (authenticated) return <Outlet />;
  if (checked) return <Navigate to="/login" replace />;

  return (
    <main className="grid min-h-dvh place-items-center bg-background text-sm text-muted-foreground">
      <p role="status">Checking your session…</p>
    </main>
  );
}
