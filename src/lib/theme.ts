import { useSyncExternalStore } from "react";

/** Current theme from <html data-theme>, read each frame by the canvas loops. */
export function isLight(): boolean {
  return document.documentElement.dataset.theme === "light";
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/** true in the light theme; re-renders the component when the theme changes */
export function useLight(): boolean {
  return useSyncExternalStore(subscribe, isLight, () => false);
}
