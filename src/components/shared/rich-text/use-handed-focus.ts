import { useLayoutEffect, type RefObject } from "react";

/**
 * A text is drawn by several elements, one after the other, until its editor is there: the one
 * that goes says whether it had the focus, the one that takes its place receives it.
 */
export function useHandedFocus(id: string, focusRef: RefObject<boolean>) {
  useLayoutEffect(() => {
    if (focusRef.current) document.getElementById(id)?.focus({ preventScroll: true });
    return () => {
      focusRef.current = document.activeElement?.id === id;
    };
  }, [id, focusRef]);
}
