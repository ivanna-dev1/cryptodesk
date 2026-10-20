"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Ринок" },
  { href: "/wallet", label: "Гаманець" },
] as const;

// Окремий клієнтський компонент: usePathname працює лише на клієнті,
// а layout лишається серверним.
export function NavLinks() {
  const pathname = usePathname();

  return LINKS.map(({ href, label }) => {
    const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
          active ? "bg-(--card) text-(--accent)" : "text-foreground/70 hover:text-foreground"
        }`}
      >
        {label}
      </Link>
    );
  });
}
