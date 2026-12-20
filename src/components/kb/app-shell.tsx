import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Building2,
  Code2,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  Settings,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import type { Session } from "@/lib/auth";
import { Logo } from "./logo";

type NavItem = {
  to:
    | "/dashboard"
    | "/knowledge-base"
    | "/playground"
    | "/widget"
    | "/settings"
    | "/change-password"
    | "/admin";
  label: string;
  icon: LucideIcon;
};

const COMPANY_NAV: NavItem[] = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/knowledge-base", label: "Knowledge base", icon: BookOpen },
  { to: "/playground", label: "Chat playground", icon: MessagesSquare },
  { to: "/widget", label: "Install widget", icon: Code2 },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/change-password", label: "Change password", icon: KeyRound },
];

const ADMIN_NAV: NavItem[] = [{ to: "/admin", label: "Companies", icon: Building2 }];

export function AppShell({ session, children }: { session: Session; children: ReactNode }) {
  const { signOut } = useAuth();
  const items = session.role === "super_admin" ? ADMIN_NAV : COMPANY_NAV;
  const roleLabel = session.role === "super_admin" ? "Super admin" : "Company";

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="flex items-center justify-between gap-3 px-5 py-4 lg:py-6">
          <Link to="/" className="text-sidebar-accent-foreground">
            <Logo />
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:hidden"
            onClick={() => void signOut()}
          >
            <LogOut />
            Sign out
          </Button>
        </div>
        <nav
          aria-label="Main"
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              activeProps={{
                className:
                  "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground",
              }}
            >
              <item.icon className="size-4 shrink-0" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden border-t border-sidebar-border p-4 lg:block">
          <p className="text-xs tracking-wide text-sidebar-foreground/60 uppercase">{roleLabel}</p>
          <p className="mt-1 truncate text-sm text-sidebar-accent-foreground" title={session.email}>
            {session.email}
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-3 w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            onClick={() => void signOut()}
          >
            <LogOut />
            Sign out
          </Button>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
