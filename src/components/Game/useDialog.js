import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]';

/**
 * Turns an element into a modal dialog: focus moves in and stays in, Escape
 * closes it, the page behind stops scrolling, and focus goes back at the end.
 */
export default function useDialog(onClose) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    const root = document.documentElement;
    const before = document.activeElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    (dialog.querySelector("[data-autofocus]") || dialog).focus({ preventScroll: true });

    const handleKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const stops = Array.from(dialog.querySelectorAll(FOCUSABLE)).filter(
        (element) => element.offsetParent !== null,
      );
      if (!stops.length) {
        event.preventDefault();
        return;
      }
      const inside = dialog.contains(document.activeElement);
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      if (!inside || document.activeElement === edge || document.activeElement === dialog) {
        event.preventDefault();
        (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      root.style.overflow = overflow;
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
    };
  }, []);

  return ref;
}
