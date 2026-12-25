import {
  UserRound,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  Truck,
  ChevronDown,
} from "lucide-react";
import { products } from "@/modules/store/constants/catalog";
import { useState, useRef, useEffect } from "react";
export const categories = ["All gear", ...new Set(products.map((p) => p[1]))];
export function AppHeader({
  signedIn,
  count,
  saved,
  filter,
  browse,
  open,
}: {
  signedIn: boolean;
  count: number;
  saved: number;
  filter: string;
  browse: (value: string) => void;
  open: (name: string) => void;
}) {
  const [expanded, set] = useState(false);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    function close(e: Event) {
      if (!nav.current?.contains(e.target as Node)) set(false);
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, []);
  function link(c: string) {
    return (
      <button
        key={c}
        className="navlink"
        aria-pressed={filter === c}
        onClick={() => {
          set(false);
          browse(c);
        }}
      >
        {c === "All gear" ? "Shop all" : c}
      </button>
    );
  }
  return (
    <>
      <div className="notice">
        <Truck size={16} /> Delivery across Bangladesh <span /> Cash on delivery
      </div>
      <header className="wrap">
        <div className="flex items-center gap-2">
          <button
            className="lg:hidden icon"
            aria-label="Open menu"
            onClick={() => open("menu")}
          >
            <Menu />
          </button>
          <a href="/" className="brand">
            <i className="stripes" />
            KICKOFF
          </a>
        </div>
        <nav
          ref={nav}
          className="hidden lg:flex items-stretch gap-8 relative"
          aria-label="Shop categories"
          onKeyDown={(e) => {
            if (e.key === "Escape") set(false);
          }}
        >
          {categories.slice(0, 4).map(link)}
          <button
            className="navlink flex items-center gap-1"
            aria-expanded={expanded}
            onClick={() => set(!expanded)}
          >
            Equipment <ChevronDown size={16} />
          </button>
          {expanded && (
            <div className="subnav">{categories.slice(4).map(link)}</div>
          )}
        </nav>
        <div className="flex items-center sm:gap-2">
          <button
            className="icon"
            aria-label="Search products"
            onClick={() => open("search")}
          >
            <Search />
          </button>
          <a
            className="icon"
            href={signedIn ? "/account" : "/auth/signin"}
            aria-label={signedIn ? "My account" : "Sign in"}
          >
            <UserRound fill={signedIn ? "var(--lime)" : "none"} />
          </a>
          <button
            className="icon"
            aria-label={"Saved items, " + saved}
            onClick={() => browse("Saved items")}
          >
            <Heart fill={saved ? "currentColor" : "none"} />
          </button>
          <button
            className="icon"
            aria-label={"Shopping bag, " + count}
            onClick={() => open("bag")}
          >
            <ShoppingBag />
            <span>{count}</span>
          </button>
        </div>
      </header>
    </>
  );
}
