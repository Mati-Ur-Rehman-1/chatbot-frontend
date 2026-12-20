import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { Building2, Loader2, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { AdminOnly } from "@/components/kb/guards";
import { ErrorBlock, LoadingBlock, PageHeader, Panel } from "@/components/kb/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, errorMessage } from "@/lib/api";
import type { AdminCompany } from "@/lib/api";
import { pageHead } from "@/lib/head";
import { companiesQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: z.object({ q: z.string().optional(), status: z.string().optional() }),
  head: () =>
    pageHead("Companies", "Approve companies and review who uses the chatbot.", { noindex: true }),
  component: () => (
    <AdminOnly>
      <AdminPage />
    </AdminOnly>
  ),
});

const FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
];

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : format(date, "d MMM yyyy");
}

function AdminPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const companies = useQuery(companiesQuery);

  const status = search.status === "pending" || search.status === "approved" ? search.status : "all";
  const term = (search.q ?? "").trim().toLowerCase();

  const toggle = useMutation({
    mutationFn: api.toggleApproval,
    onSuccess: (result) => {
      toast.success(result.is_approved ? "Company approved." : "Approval removed.");
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: companiesQuery.queryKey }),
  });

  const all = companies.data?.companies ?? [];
  const pendingCount = all.filter((company) => !company.is_approved).length;
  const rows = all.filter((company) => {
    if (status === "pending" && company.is_approved) return false;
    if (status === "approved" && !company.is_approved) return false;
    if (term.length === 0) return true;
    return (
      company.company_name.toLowerCase().includes(term) ||
      company.email.toLowerCase().includes(term) ||
      (company.allowed_domain ?? "").toLowerCase().includes(term)
    );
  });

  return (
    <>
      <PageHeader
        title="Companies"
        description="Every registered company. A company can use the chatbot only after you approve it."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void companies.refetch()}
            disabled={companies.isFetching}
          >
            <RefreshCw className={cn(companies.isFetching && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Registered" value={all.length} />
        <Stat label="Approved" value={all.length - pendingCount} />
        <Stat label="Waiting for approval" value={pendingCount} highlight={pendingCount > 0} />
      </div>

      <Panel className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Filter">
            {FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                aria-pressed={status === filter.value}
                onClick={() =>
                  void navigate({
                    to: ".",
                    replace: true,
                    search: (prev) =>
                      filter.value === "all"
                        ? { ...(prev.q ? { q: prev.q } : {}) }
                        : { ...prev, status: filter.value },
                  })
                }
                className={cn(
                  "cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  status === filter.value
                    ? "bg-card shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search companies"
              placeholder="Search name, email or domain"
              className="pl-9"
              value={search.q ?? ""}
              onChange={(event) => {
                const value = event.target.value;
                void navigate({
                  to: ".",
                  replace: true,
                  search: (prev) =>
                    value.length > 0
                      ? { ...prev, q: value }
                      : { ...(prev.status ? { status: prev.status } : {}) },
                });
              }}
            />
          </div>
        </div>

        {companies.isPending ? (
          <LoadingBlock />
        ) : companies.isError ? (
          <ErrorBlock
            message={errorMessage(companies.error)}
            onRetry={() => void companies.refetch()}
          />
        ) : rows.length === 0 ? (
          <div className="py-12 text-center">
            <Building2 className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-medium">
              {all.length === 0 ? "No companies have registered yet" : "No companies match"}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Allowed domain</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((company) => (
                <CompanyRow
                  key={company.id}
                  company={company}
                  busy={toggle.isPending && toggle.variables.company_id === company.id}
                  onToggle={() =>
                    toggle.mutate({ company_id: company.id, is_approved: !company.is_approved })
                  }
                />
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <Panel className={cn(highlight && "border-warning/40 bg-warning-soft")}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-4xl font-semibold">{value}</p>
    </Panel>
  );
}

function CompanyRow({
  company,
  busy,
  onToggle,
}: {
  company: AdminCompany;
  busy: boolean;
  onToggle: () => void;
}) {
  const color = company.color ?? "";
  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <span
            className="size-3 shrink-0 rounded-full border"
            style={{ backgroundColor: color.length > 0 ? color : "transparent" }}
            title={color.length > 0 ? `Widget colour ${color}` : undefined}
          />
          <div className="min-w-0">
            <p className="truncate font-medium">{company.company_name}</p>
            <p className="truncate text-sm text-muted-foreground">{company.email}</p>
          </div>
        </div>
      </TableCell>
      <TableCell className="text-muted-foreground">{company.allowed_domain ?? "Not set"}</TableCell>
      <TableCell className="whitespace-nowrap text-muted-foreground">
        {formatDate(company.created_at)}
      </TableCell>
      <TableCell>
        <span
          className={cn(
            "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
            company.is_approved ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
          )}
        >
          {company.is_approved ? "Approved" : "Pending"}
        </span>
      </TableCell>
      <TableCell className="text-right">
        <Button
          size="sm"
          variant={company.is_approved ? "outline" : "default"}
          disabled={busy}
          onClick={onToggle}
        >
          {busy ? <Loader2 className="animate-spin" /> : null}
          {company.is_approved ? "Unapprove" : "Approve"}
        </Button>
      </TableCell>
    </TableRow>
  );
}
