import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { documentState } from "@/lib/queries";

export function StatusBadge({ status }: { status: string }) {
  const state = documentState(status);
  const label = `${status.charAt(0).toUpperCase()}${status.slice(1).replaceAll("_", " ")}`;

  if (state === "ready") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-xs font-medium text-success">
        <CheckCircle2 className="size-3.5" />
        {label}
      </span>
    );
  }
  if (state === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">
        <AlertCircle className="size-3.5" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-2.5 py-1 text-xs font-medium text-warning">
      <Loader2 className="size-3.5 animate-spin" />
      {label}
    </span>
  );
}
