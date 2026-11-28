"use client";

import { useEffect, useState } from "react";

/** True while Caps Lock is on. Browsers only report it on key/pointer events, so we listen to those. */
export function useCapsLock() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = (e: KeyboardEvent | MouseEvent) => {
      if (typeof e.getModifierState === "function") setOn(e.getModifierState("CapsLock"));
    };
    window.addEventListener("keydown", read);
    window.addEventListener("keyup", read);
    window.addEventListener("pointerdown", read);
    return () => {
      window.removeEventListener("keydown", read);
      window.removeEventListener("keyup", read);
      window.removeEventListener("pointerdown", read);
    };
  }, []);
  return on;
}
