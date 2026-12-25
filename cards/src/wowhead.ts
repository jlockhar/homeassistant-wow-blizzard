interface WowheadPowerApi {
  showTooltip?: (event: MouseEvent, tooltip: string) => void;
  moveTooltip?: (event: MouseEvent) => void;
  hideTooltip?: () => void;
}

interface WowheadTooltipsApi {
  triggerTooltip?: (target: HTMLAnchorElement, event: MouseEvent) => void;
  cursorUpdate?: (event: MouseEvent) => void;
  hide?: () => void;
}

declare global {
  interface Window {
    whTooltips?: {
      colorLinks: boolean;
      iconizeLinks: boolean;
      renameLinks: boolean;
    };
    $WowheadPower?: WowheadPowerApi;
    WH?: {
      Tooltips?: WowheadTooltipsApi;
    };
    _whScriptLoaded?: boolean;
  }
}

const SCRIPT_URL = "https://wow.zamimg.com/js/tooltips.js";

let loadPromise: Promise<boolean> | undefined;

function isReady(): boolean {
  return (
    typeof window.$WowheadPower?.showTooltip === "function" ||
    typeof window.WH?.Tooltips?.triggerTooltip === "function"
  );
}

/** Load the public Wowhead tooltip widget once for all character cards. */
export function loadWowheadTooltips(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (isReady()) return Promise.resolve(true);
  if (loadPromise) return loadPromise;
  if (window._whScriptLoaded) return Promise.resolve(false);

  window.whTooltips = { colorLinks: true, iconizeLinks: false, renameLinks: false };
  window._whScriptLoaded = true;

  const script = document.createElement("script");
  script.src = SCRIPT_URL;
  script.async = true;

  loadPromise = new Promise((resolve) => {
    script.addEventListener(
      "load",
      () => {
        if (isReady()) {
          resolve(true);
          return;
        }
        console.warn("Wowhead's tooltip script loaded without a supported tooltip API; using built-in equipment tooltips.");
        window._whScriptLoaded = false;
        loadPromise = undefined;
        resolve(false);
      },
      { once: true },
    );
    script.addEventListener(
      "error",
      () => {
        console.warn("Could not load Wowhead's tooltip script; using built-in equipment tooltips.");
        window._whScriptLoaded = false;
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

function notifyFallback(target: EventTarget | null | undefined, error?: unknown): void {
  console.warn("Could not show the Wowhead equipment tooltip; using the built-in tooltip.", error);
  if (target instanceof Element) {
    target.dispatchEvent(new CustomEvent("wowhead-tooltip-unavailable", { bubbles: true, composed: true }));
  }
}

/** Bridge mouse events from the card's Shadow DOM to Wowhead's document-level tooltip API. */
export function showWowheadTooltip(event: MouseEvent): void {
  const target = event.currentTarget;
  showWowheadTooltipForTarget(event, target instanceof HTMLAnchorElement ? target : undefined);
}

function showWowheadTooltipForTarget(event: MouseEvent, target: HTMLAnchorElement | undefined): void {
  const tooltip = target?.dataset.wowhead;
  const showTooltip = window.$WowheadPower?.showTooltip;
  const triggerTooltip = window.WH?.Tooltips?.triggerTooltip;
  if (!target || !tooltip || (!showTooltip && !triggerTooltip)) {
    notifyFallback(target);
    return;
  }
  try {
    if (showTooltip) {
      showTooltip(event, tooltip);
    } else {
      triggerTooltip?.(target, event);
    }
  } catch (error) {
    notifyFallback(target, error);
  }
}

export function moveWowheadTooltip(event: MouseEvent): void {
  try {
    const moveTooltip = window.$WowheadPower?.moveTooltip;
    if (moveTooltip) {
      moveTooltip(event);
    } else {
      window.WH?.Tooltips?.cursorUpdate?.(event);
    }
  } catch (error) {
    notifyFallback(event.currentTarget, error);
  }
}

export function hideWowheadTooltip(event: Event): void {
  try {
    const hideTooltip = window.$WowheadPower?.hideTooltip;
    if (hideTooltip) {
      hideTooltip();
    } else {
      window.WH?.Tooltips?.hide?.();
    }
  } catch (error) {
    notifyFallback(event.currentTarget, error);
  }
}

/** Show the tooltip on the first tap; a second tap follows the item's Wowhead link. */
export function touchWowheadTooltip(event: TouchEvent): void {
  const target = event.currentTarget;
  if (!(target instanceof HTMLAnchorElement)) return;

  const lastTouch = Number(target.dataset.whTouchAt);
  if (lastTouch && Date.now() - lastTouch < 4000) {
    delete target.dataset.whTouchAt;
    return;
  }

  event.preventDefault();
  target.dataset.whTouchAt = String(Date.now());
  const touch = event.changedTouches[0];
  if (!touch) return;
  const pointer = new MouseEvent("mouseover", {
    clientX: touch.clientX,
    clientY: touch.clientY,
    screenX: touch.screenX,
    screenY: touch.screenY,
  });
  showWowheadTooltipForTarget(pointer, target);
}
