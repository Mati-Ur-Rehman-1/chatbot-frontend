import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";

/** Pages for company owners; a super admin is sent to the admin dashboard. */
export function CompanyOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  if (!session) return null;
  if (session.role !== "company_owner") return <Navigate to="/admin" />;
  return <>{children}</>;
}

/** Pages for the super admin; a company owner is sent to their overview. */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  if (!session) return null;
  if (session.role !== "super_admin") return <Navigate to="/dashboard" />;
  return <>{children}</>;
}
