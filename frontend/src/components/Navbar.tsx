"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";
import { Menu, X, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

const PROTECTED_PATHS = ["/dashboard", "/ingest", "/memory", "/diff"];

const navItems = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/ingest", label: "Ingest" },
  { href: "/memory", label: "Memory" },
  { href: "/diff", label: "Timeline" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    router.push("/");
  };

  const isProtected = (href: string) =>
    PROTECTED_PATHS.some((p) => href.startsWith(p));

  const handleNavClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      if (!user && isProtected(href)) {
        e.preventDefault();
        router.push(`/login?redirect=${encodeURIComponent(href)}`);
      }
    },
    [user, router]
  );

  const avatarUrl = user?.user_metadata?.avatar_url;
  const displayName =
    user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-(--border)/80 bg-(--background)/70 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <svg width="24" height="24" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2" className="text-zinc-900 dark:text-zinc-100" />
            <circle cx="16" cy="10" r="3" fill="currentColor" className="text-zinc-900 dark:text-zinc-100" />
            <circle cx="10" cy="20" r="3" fill="currentColor" className="text-zinc-900 dark:text-zinc-100" />
            <circle cx="22" cy="20" r="3" fill="currentColor" className="text-zinc-900 dark:text-zinc-100" />
            <line x1="16" y1="13" x2="10" y2="17" stroke="currentColor" strokeWidth="1.5" className="text-zinc-900 dark:text-zinc-100" />
            <line x1="16" y1="13" x2="22" y2="17" stroke="currentColor" strokeWidth="1.5" className="text-zinc-900 dark:text-zinc-100" />
            <line x1="10" y1="20" x2="22" y2="20" stroke="currentColor" strokeWidth="1.5" className="text-zinc-900 dark:text-zinc-100" />
          </svg>
          <span className="text-lg font-semibold tracking-tight">
            Inferarc
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors duration-150 ${
                pathname === item.href
                  ? "text-(--text-primary) bg-(--surface-elevated)"
                  : "text-(--text-muted) hover:text-(--text-primary)"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          {user ? (
            <div className="hidden sm:flex items-center gap-2.5">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  className="w-8 h-8 rounded-full border border-(--border)"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-(--surface-elevated) flex items-center justify-center text-xs font-medium text-(--text-secondary)">
                  {displayName[0].toUpperCase()}
                </div>
              )}
              <span className="text-sm text-(--text-secondary) max-w-30 truncate">
                {displayName}
              </span>
              <button
                onClick={handleSignOut}
                className="p-1.5 rounded-md text-(--text-muted) hover:text-(--text-primary) hover:bg-(--surface-elevated) transition-colors"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex h-9 px-4 items-center justify-center rounded-lg text-sm font-medium bg-(--accent) text-background hover:bg-(--accent-hover) transition-colors duration-150"
            >
              Sign In
            </Link>
          )}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-md text-(--text-secondary) hover:bg-(--surface-elevated) transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-(--border) bg-background">
          <nav className="flex flex-col px-6 py-3 gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  handleNavClick(e, item.href);
                  setMobileOpen(false);
                }}
                className={`px-3 py-2 text-sm rounded-md transition-colors duration-150 ${
                  pathname === item.href
                    ? "text-(--text-primary) bg-(--surface-elevated)"
                    : "text-(--text-muted) hover:text-(--text-primary)"
                }`}
              >
                {item.label}
              </Link>
            ))}
            {user ? (
              <button
                onClick={() => {
                  handleSignOut();
                  setMobileOpen(false);
                }}
                className="px-3 py-2 text-sm rounded-md text-left text-(--text-muted) hover:text-(--text-primary) transition-colors flex items-center gap-2"
              >
                <LogOut size={14} />
                Sign Out
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 text-sm rounded-md text-(--text-primary) bg-(--surface-elevated)"
              >
                Sign In
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
