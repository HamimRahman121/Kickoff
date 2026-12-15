"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { z } from "zod";
type Bag = { id: string; items: Record<string, number> };
const Context = createContext<{
  bag: Bag;
  change: (sku?: string, count?: number) => void;
} | null>(null);
export const useCart = () => useContext(Context)!;
export function CartProvider({ children }: { children: ReactNode }) {
  const [bag, set] = useState<Bag>({ id: "", items: {} });
  useEffect(() => {
    try {
      const result = z
        .object({
          id: z.uuid(),
          items: z.record(z.string(), z.int().min(1).max(10)),
        })
        .safeParse(JSON.parse(localStorage.getItem("kickoff") || "null"));
      if (result.success) {
        set(result.data);
        return;
      }
    } catch {}
    set({ id: crypto.randomUUID(), items: {} });
  }, []);
  useEffect(() => {
    if (bag.id)
      try {
        localStorage.setItem("kickoff", JSON.stringify(bag));
      } catch {}
  }, [bag]);
  function change(sku?: string, count = 0) {
    const items = sku ? { ...bag.items } : {};
    if (sku) {
      if (count > 0) items[sku] = count;
      else delete items[sku];
    }
    set({ id: crypto.randomUUID(), items });
  }
  return (
    <Context.Provider value={{ bag, change }}>{children}</Context.Provider>
  );
}
