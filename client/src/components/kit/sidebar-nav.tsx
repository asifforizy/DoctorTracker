"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GridIcon, StethoscopeIcon, UsersIcon } from "@/components/icons";
import { cn } from "@/components/ui";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: GridIcon },
  { href: "/doctors", label: "Doctors", icon: StethoscopeIcon },
  { href: "/patients", label: "Patients", icon: UsersIcon },
] as const;

/** True for the section itself and anything nested under it. */
const isActive = (pathname: string, href: string): boolean =>
  pathname === href || pathname.startsWith(`${href}/`);

export const SidebarNav = ({ expanded = true }: { expanded?: boolean }) => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex-1 overflow-y-auto py-4",
        expanded ? "px-3" : "px-2 lg:px-3",
      )}
    >
      <p
        className={cn(
          "px-2 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-faint",
          expanded ? "" : "hidden lg:block",
        )}
      >
        Manage
      </p>

      <ul className="flex flex-col gap-0.5">
        {navItems.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={item.label}
                className={cn(
                  "relative flex h-10 items-center gap-2.5 rounded-lg px-3 text-[13.5px] font-medium transition-colors duration-150",
                  expanded ? "" : "justify-center lg:justify-start",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-muted hover:bg-slate-100 hover:text-ink",
                )}
              >
                {/* 2px active indicator instead of a solid fill. */}
                <span
                  aria-hidden
                  className={cn(
                    "absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-accent transition-opacity duration-150",
                    active ? "opacity-100" : "opacity-0",
                  )}
                />
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-accent" : "text-slate-400",
                  )}
                />
                <span
                  className={cn(
                    "truncate",
                    expanded ? "" : "hidden lg:inline",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
