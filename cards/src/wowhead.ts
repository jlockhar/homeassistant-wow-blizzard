interface WowheadTooltipConfig {
  colorLinks: boolean;
  iconizeLinks: boolean;
  renameLinks: boolean;
}

interface WowheadApi {
  Tooltips?: {
    refreshLinks?: (element?: Element) => void;
  };
}

declare global {
  interface Window {
    whTooltips?: WowheadTooltipConfig;
    WH?: WowheadApi;
  }
}

const SCRIPT_URL = "https://wow.zamimg.com/js/tooltips.js";

let loadPromise: Promise<boolean> | undefined;

function isReady(): boolean {
  return typeof window !== "undefined" && typeof window.WH?.Tooltips?.refreshLinks === "function";
}

/** Load Wowhead's tooltip widget once; false lets callers keep their fallback tooltip. */
export function loadWowheadTooltips(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (isReady()) return Promise.resolve(true);
  if (loadPromise) return loadPromise;

  window.whTooltips ??= { colorLinks: true, iconizeLinks: false, renameLinks: false };

  const script = document.createElement("script");
  script.src = SCRIPT_URL;
  script.async = true;
  script.dataset.wowheadTooltips = "true";

  loadPromise = new Promise((resolve) => {
    script.addEventListener(
      "load",
      () => {
        if (isReady()) {
          resolve(true);
          return;
        }
        console.warn("Wowhead's tooltip script loaded without its tooltip API; using built-in equipment tooltips.");
        loadPromise = undefined;
        resolve(false);
      },
      { once: true },
    );
    script.addEventListener(
      "error",
      () => {
        console.warn("Could not load Wowhead's tooltip script; using built-in equipment tooltips.");
        script.remove();
        loadPromise = undefined;
        resolve(false);
      },
      { once: true },
    );
    document.head.append(script);
  });
  return loadPromise;
}

/** Initialize Wowhead links added after the widget's initial page scan. */
export function refreshWowheadLinks(container: Element): boolean {
  const refresh = window.WH?.Tooltips?.refreshLinks;
  if (!refresh) return false;
  try {
    refresh(container);
    return true;
  } catch (error) {
    console.warn("Could not initialize Wowhead equipment tooltips; using built-in tooltips.", error);
    return false;
  }
}
