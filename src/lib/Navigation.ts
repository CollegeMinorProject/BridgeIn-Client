import type { NavigateFunction } from "react-router-dom";

// Filled in by <NavigationSetter /> once the router is mounted.
let navigate: NavigateFunction | null = null;

export const setNavigate = (nav: NavigateFunction): void => {
  navigate = nav;
};

export const navigateTo = (path: string): void => {
  if (navigate) {
    navigate(path);
  } else {
    // Router not mounted yet (e.g. interceptor fired before React rendered) — fall back.
    window.location.href = path;
  }
};
