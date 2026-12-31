"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

const EDGE_ZONE = 28;
const OPEN_RATIO = 0.28;

type DragGesture = {
  mode: "open" | "close";
  startX: number;
  startY: number;
  startTime: number;
  width: number;
  moved: boolean;
  visible: number;
};

export default function MobileProductFilters({
  activeKey,
  activeCount,
  children,
}: {
  activeKey: string;
  activeCount: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [dragVisible, setDragVisible] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const gestureRef = useRef<DragGesture | null>(null);

  const close = useCallback(() => {
    setDragVisible(null);
    setOpen(false);
  }, []);

  useEffect(() => {
    close();
  }, [activeKey, close]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (desktop.matches) close();
    };
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, [close]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const trigger = triggerRef.current;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    }, 30);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      const previous = previousFocusRef.current;
      const active = document.activeElement;
      const focusInsidePanel = active instanceof Node && Boolean(panel?.contains(active));
      if (previous && previous !== document.body && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      } else if (focusInsidePanel && trigger && trigger.getClientRects().length > 0) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [open, close]);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 1023px)");

    const handleStart = (event: TouchEvent) => {
      if (!mobile.matches || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const panel = panelRef.current;
      const width = panel?.offsetWidth || Math.min(window.innerWidth * 0.92, 380);
      if (!open) {
        if (touch.clientX < window.innerWidth - EDGE_ZONE) return;
        gestureRef.current = {
          mode: "open",
          startX: touch.clientX,
          startY: touch.clientY,
          startTime: performance.now(),
          width,
          moved: false,
          visible: 0,
        };
        return;
      }
      if (!panel || !(event.target instanceof Node) || !panel.contains(event.target)) return;
      gestureRef.current = {
        mode: "close",
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: performance.now(),
        width,
        moved: false,
        visible: width,
      };
    };

    const handleMove = (event: TouchEvent) => {
      const gesture = gestureRef.current;
      if (!gesture || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const horizontal =
        gesture.mode === "open" ? gesture.startX - touch.clientX : touch.clientX - gesture.startX;
      const vertical = Math.abs(touch.clientY - gesture.startY);

      if (!gesture.moved) {
        if (Math.abs(horizontal) < 6 && vertical < 6) return;
        if (vertical > Math.abs(horizontal)) {
          if (vertical > 8) gestureRef.current = null;
          return;
        }
        if (horizontal <= 6) {
          if (gesture.mode === "close" && horizontal < -6) gestureRef.current = null;
          return;
        }
        gesture.moved = true;
      }

      if (event.cancelable) event.preventDefault();
      const nextVisible =
        gesture.mode === "open"
          ? Math.max(0, Math.min(gesture.width, horizontal))
          : Math.max(0, Math.min(gesture.width, gesture.width - horizontal));
      gesture.visible = nextVisible;
      setDragVisible(nextVisible);
    };

    const handleEnd = () => {
      const gesture = gestureRef.current;
      gestureRef.current = null;
      if (!gesture || !gesture.moved) return;
      const elapsed = Math.max(1, performance.now() - gesture.startTime);
      const travelled =
        gesture.mode === "open" ? gesture.visible : gesture.width - gesture.visible;
      const velocity = travelled / elapsed;
      setDragVisible(null);
      if (gesture.mode === "open") {
        const progress = gesture.visible / gesture.width;
        setOpen(progress >= OPEN_RATIO || velocity >= 0.35);
      } else {
        const closedProgress = (gesture.width - gesture.visible) / gesture.width;
        setOpen(!(closedProgress >= 0.25 || velocity >= 0.35));
      }
    };

    window.addEventListener("touchstart", handleStart, { passive: true });
    window.addEventListener("touchmove", handleMove, { passive: false });
    window.addEventListener("touchend", handleEnd, { passive: true });
    window.addEventListener("touchcancel", handleEnd, { passive: true });

    return () => {
      window.removeEventListener("touchstart", handleStart);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleEnd);
      window.removeEventListener("touchcancel", handleEnd);
    };
  }, [open]);

  const visible = open || dragVisible !== null;
  const drawerStyle =
    dragVisible !== null
      ? {
          transform: `translateX(calc(100% - ${dragVisible}px))`,
          transition: "none",
        }
      : undefined;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="mobile-product-filters"
        className="btn btn-outline btn-sm lg:hidden"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        Filters
        {activeCount > 0 ? (
          <span className="inline-flex h-5 min-w-5 items-center justify-center bg-ink px-1.5 text-[11px] font-bold text-white">
            {activeCount}
          </span>
        ) : null}
      </button>

      <div
        aria-hidden="true"
        onClick={close}
        className={`fixed inset-0 z-[60] bg-ink/45 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          visible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <div
        ref={panelRef}
        id="mobile-product-filters"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-filters-title"
        aria-hidden={!visible}
        inert={!visible}
        style={drawerStyle}
        onClick={(event) => {
          const target = event.target;
          if (target instanceof Element && target.closest("a")) close();
        }}
        className={`fixed right-0 top-0 z-[70] flex h-[100dvh] w-[min(92vw,380px)] flex-col border-l border-rule bg-paper lg:hidden ${
          dragVisible === null ? "transition-transform duration-300 ease-out" : ""
        } ${
          dragVisible !== null ? "" : open ? "translate-x-0" : "translate-x-full"
        } ${visible ? "" : "pointer-events-none"}`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-rule bg-white px-5 py-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-soft">
              Product catalog
            </p>
            <h2 id="mobile-filters-title" className="mt-0.5 text-base font-semibold text-ink">
              Filter products
            </h2>
            <p className="mt-1 text-[11px] text-ink-soft">Swipe right on this panel to close.</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={close}
            className="btn btn-ghost btn-sm shrink-0"
            aria-label="Close filters"
          >
            Close
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 pb-8">{children}</div>
      </div>
    </>
  );
}
