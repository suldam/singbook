"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "노래책", icon: "🎶" },
  { href: "/roulette", label: "랜덤 뽑기", icon: "🎡" },
  { href: "/admin", label: "곡 관리", icon: "🔒" },
];

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-white/40 glass">
      <div className="container-cute flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 transition-transform hover:scale-105">
          <span className="text-2xl">🎵</span>
          <span className="bg-gradient-to-r from-peach-500 to-lavender-400 bg-clip-text text-lg font-extrabold text-transparent">
            설담의 노래책
          </span>
        </Link>

        <nav className="flex items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/" || pathname === "/songs"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-all duration-300 sm:px-4 ${
                  active
                    ? "bg-peach-gradient text-white shadow-soft"
                    : "text-ink-700 hover:bg-white/60"
                }`}
              >
                <span>{item.icon}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
