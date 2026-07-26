"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

const NAV = [
  { href: "/", label: "Обзор" },
  { href: "/transactions", label: "Операции" },
  { href: "/accounts", label: "Счета" },
  { href: "/categories", label: "Категории" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-black/50 dark:text-white/50">
        Загрузка...
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex flex-1">
      <aside className="w-56 shrink-0 border-r border-black/10 dark:border-white/10 p-4 flex flex-col">
        <h1 className="text-lg font-semibold mb-6">FinTrack</h1>
        <nav className="space-y-1 flex-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`block rounded-md px-3 py-2 text-sm transition-colors ${
                pathname === item.href
                  ? "bg-emerald-600 text-white"
                  : "hover:bg-black/5 dark:hover:bg-white/10"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-black/10 dark:border-white/10 pt-3 space-y-2">
          <p className="text-sm text-black/60 dark:text-white/60 truncate">
            {user.name}
          </p>
          <button
            onClick={logout}
            className="w-full text-left text-sm rounded-md px-3 py-2 border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            Выйти
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-6">{children}</main>
    </div>
  );
}
