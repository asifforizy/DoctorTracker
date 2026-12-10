"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CloseIcon, LogoutIcon, MenuIcon } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { SidebarNav } from "@/components/kit/sidebar-nav";
import { Spinner, cn } from "@/components/ui";
import { useAuth } from "@/lib/auth-context";

/** Titles used in the top bar, most specific first. */
const TOPBAR_TITLES: Array<{ match: RegExp; title: string }> = [
  { match: /^\/doctors\/[^/]+/, title: "Doctor profile" },
  { match: /^\/doctors/, title: "Doctors" },
  { match: /^\/patients/, title: "Patients" },
  { match: /^\/dashboard/, title: "Dashboard" },
];

const titleFor = (pathname: string): string =>
  TOPBAR_TITLES.find((entry) => entry.match.test(pathname))?.title ??
  "Doctor Tracker";

/**
 * Admin area chrome: a fixed sidebar, a sticky 64px top bar and a scrollable
 * content column capped at 1200px.
 *
 * The sidebar is full width from `lg`, an icon-only 64px rail from `md`, and
 * a slide-over drawer below that.
 */
export const AppShell = ({ children }: { children: ReactNode }) => {
  const { user, loading, isAdmin, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isDashboard = pathname === "/dashboard";

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    // Non-admins only see their own dashboard view.
    if (!isAdmin && !isDashboard) {
      router.replace("/dashboard");
    }
  }, [loading, user, isAdmin, isDashboard, router]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  if (loading || !user) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-app">
        <Spinner className="h-6 w-6 text-accent" />
      </main>
    );
  }

  const onSignOut = async () => {
    setSigningOut(true);

    try {
      await logout();
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  };

  /**
   * `expanded` is passed explicitly rather than inferred from a breakpoint:
   * the drawer is only ever rendered below `md`, where the responsive
   * classes would otherwise hide every label.
   */
  const sidebar = (expanded: boolean) => (
    <div className="flex h-full flex-col bg-surface">
      {/* Brand — 64px header row */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center gap-2.5 border-b border-line",
          expanded ? "px-5" : "justify-center px-2 lg:justify-start lg:px-5",
        )}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-accent text-[13px] font-bold text-white">
          D
        </span>
        {expanded ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold leading-tight tracking-[-0.01em] text-ink">
              Doctor Tracker
            </p>
            <p className="truncate text-[11px] leading-tight text-faint">
              Admin workspace
            </p>
          </div>
        ) : (
          <div className="hidden min-w-0 flex-1 lg:block">
            <p className="truncate text-[13.5px] font-semibold leading-tight tracking-[-0.01em] text-ink">
              Doctor Tracker
            </p>
            <p className="truncate text-[11px] leading-tight text-faint">
              Admin workspace
            </p>
          </div>
        )}

        {expanded ? (
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
            className="-mr-1 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink"
          >
            <CloseIcon className="h-4.5 w-4.5" />
          </button>
        ) : null}
      </div>

      <SidebarNav expanded={expanded} />

      {/* Account block */}
      <div className="mt-auto border-t border-line p-2 lg:p-3">
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-2 py-2",
            expanded ? "" : "justify-center lg:justify-start",
          )}
        >
          <Avatar name={user.name} size="sm" tone="accent" />
          {expanded ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium leading-tight text-ink">
                {user.name}
              </p>
              <p className="truncate text-[11px] leading-tight text-muted">
                {user.email}
              </p>
            </div>
          ) : (
            <div className="hidden min-w-0 flex-1 lg:block">
              <p className="truncate text-[13px] font-medium leading-tight text-ink">
                {user.name}
              </p>
              <p className="truncate text-[11px] leading-tight text-muted">
                {user.email}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => void onSignOut()}
          disabled={signingOut}
          title="Logout"
          className={cn(
            "mt-1 flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] font-medium text-muted transition-colors duration-150 hover:bg-slate-100 hover:text-ink disabled:opacity-60",
            expanded ? "" : "justify-center lg:justify-start",
          )}
        >
          {signingOut ? (
            <Spinner className="h-4 w-4" />
          ) : (
            <LogoutIcon className="h-4 w-4" />
          )}
          <span className={expanded ? "" : "hidden lg:inline"}>
            {signingOut ? "Signing out…" : "Logout"}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-app">
      {/* Sidebar: 64px rail on tablet, 240px from lg */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-16 border-r border-line md:block lg:w-60">
        {sidebar(false)}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-slate-900/25"
          />
          <div className="relative h-full w-64 max-w-[82%] border-r border-line shadow-lg">
            {sidebar(true)}
          </div>
        </div>
      ) : null}

      <div className="md:pl-16 lg:pl-60">
        {/* Top bar — 64px, sticky, quiet */}
        <header className="sticky top-0 z-20 h-16 border-b border-line bg-surface/90 backdrop-blur-sm">
          <div className="mx-auto flex h-full max-w-[1200px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="-ml-1 shrink-0 rounded-lg p-2 text-muted transition-colors hover:bg-slate-100 hover:text-ink md:hidden"
            >
              <MenuIcon className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-ink">
                {titleFor(pathname)}
              </p>
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden text-[12px] text-muted sm:inline">
                {isAdmin ? "Administrator" : "Member"}
              </span>
              <Avatar name={user.name} size="sm" tone="accent" />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
};
