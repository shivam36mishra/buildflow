import { useEffect, type RefObject } from "react";

/**
 * Calls `handler` when a pointer event occurs outside of `ref`.
 * Generic over any HTMLElement so it can be attached to a <div>, <aside>, etc.
 *
 * @param ref      Ref of the element to watch
 * @param handler  Called when a click/touch happens outside `ref`
 * @param isActive Set to false to skip attaching listeners (e.g. when a menu is closed)
 */
export function useClickOutside<T extends HTMLElement>(
  ref: RefObject<T | null>,
  handler: () => void,
  isActive: boolean = true
): void {
  useEffect(() => {
    if (!isActive) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const el = ref.current;
      if (!el || el.contains(event.target as Node)) return;
      handler();
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [ref, handler, isActive]);
}