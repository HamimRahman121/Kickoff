import { useState, useEffect } from "react";
export function useWishlist() {
  const [saved, set] = useState<number[]>([]);
  useEffect(() => {
    try {
      const ids: unknown = JSON.parse(
        localStorage.getItem("kickoff.saved") ?? "[]",
      );
      if (Array.isArray(ids)) set(ids.filter(Number.isInteger));
    } catch {}
  }, []);
  function toggle(id: number) {
    const next = saved.includes(id)
      ? saved.filter((n) => n !== id)
      : [...saved, id];
    set(next);
    try {
      localStorage.setItem("kickoff.saved", JSON.stringify(next));
    } catch {}
  }
  return { saved, toggle };
}
