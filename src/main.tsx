// main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MotionConfig } from "framer-motion";
import { uiTransition } from "@/lib/motion";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={`${import.meta.env.VITE_GOOGLE_CLIENT_ID}`}>
      <MotionConfig reducedMotion="user" transition={uiTransition}>
        <ThemeProvider attribute="class" defaultTheme="system" storageKey="theme" enableSystem>
          <TooltipProvider>
            <App />
          </TooltipProvider>
        </ThemeProvider>
      </MotionConfig>
    </GoogleOAuthProvider>
  </StrictMode>,
);
