import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { FileText, Link2, Loader2, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { CompanyOnly } from "@/components/kb/guards";
import { ErrorBlock, LoadingBlock, PageHeader, Panel } from "@/components/kb/page";
import { StatusBadge } from "@/components/kb/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, errorMessage } from "@/lib/api";
import type { KbDocument } from "@/lib/api";
import { pageHead } from "@/lib/head";
import { documentsQuery, documentState } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/knowledge-base")({
  head: () =>
    pageHead("Knowledge base", "The documents and web pages your chatbot answers from.", {
      noindex: true,
    }),
  component: () => (
    <CompanyOnly>
      <KnowledgeBase />
    </CompanyOnly>
  ),
});

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : format(date, "d MMM yyyy, HH:mm");
}

function documentName(doc: KbDocument): string {
  const name = doc.file_name ?? "";
  return name.length > 0 ? name : `Source ${doc.id}`;
}

function KnowledgeBase() {
  const queryClient = useQueryClient();
  const uploadInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [url, setUrl] = useState("");
  const [replaceTarget, setReplaceTarget] = useState<KbDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KbDocument | null>(null);

  const documents = useQuery({
    ...documentsQuery,
    // Keep checking while something is still being processed.
    refetchInterval: (query) =>
      query.state.data?.documents.some((doc) => documentState(doc.status) === "working")
        ? 4000
        : false,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: documentsQuery.queryKey });

  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) await api.uploadDocument(file);
      return files.length;
    },
    onSuccess: (count) => {
      toast.success(count === 1 ? "File added and queued." : `${count} files added and queued.`);
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: refresh,
  });

  const addUrl = useMutation({
    mutationFn: (value: string) => api.addUrl(value),
    onSuccess: () => {
      setUrl("");
      toast.success("Web page added and queued.");
    },
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: refresh,
  });

  const replace = useMutation({
    mutationFn: (input: { id: number; file: File }) => api.replaceDocument(input.id, input.file),
    onSuccess: () => toast.success("Replacement queued."),
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.deleteDocument(id),
    onSuccess: () => toast.success("Source deleted."),
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => {
      setDeleteTarget(null);
      return refresh();
    },
  });

  const startUpload = (list: FileList | null) => {
    const files = list ? Array.from(list) : [];
    if (files.length > 0) upload.mutate(files);
  };

  const rows = documents.data?.documents ?? [];

  return (
    <>
      <PageHeader
        title="Knowledge base"
        description="Your chatbot answers only from these sources. New sources are processed in the background before they're used."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Upload a document">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              startUpload(event.dataTransfer.files);
            }}
            className={cn(
              "flex flex-col items-center rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors",
              dragging ? "border-primary bg-accent" : "border-input",
            )}
          >
            <UploadCloud className="size-8 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">Drop files here, or</p>
            <Button
              className="mt-3"
              onClick={() => uploadInput.current?.click()}
              disabled={upload.isPending}
            >
              {upload.isPending ? <Loader2 className="animate-spin" /> : null}
              {upload.isPending ? "Uploading" : "Choose files"}
            </Button>
            <input
              ref={uploadInput}
              type="file"
              multiple
              className="hidden"
              aria-label="Choose files to upload"
              onChange={(event) => {
                startUpload(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
        </Panel>

        <Panel title="Add a web page">
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              addUrl.mutate(url.trim());
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="source-url">Page address</Label>
              <Input
                id="source-url"
                type="url"
                required
                placeholder="https://example.com/faq"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                The page's text is fetched once and added as a source.
              </p>
            </div>
            <Button type="submit" variant="outline" disabled={addUrl.isPending}>
              {addUrl.isPending ? <Loader2 className="animate-spin" /> : <Link2 />}
              Add page
            </Button>
          </form>
        </Panel>
      </div>

      <Panel className="mt-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Sources ({rows.length})</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void documents.refetch()}
            disabled={documents.isFetching}
          >
            <RefreshCw className={cn(documents.isFetching && "animate-spin")} />
            Refresh
          </Button>
        </div>

        {documents.isPending ? (
          <LoadingBlock />
        ) : documents.isError ? (
          <ErrorBlock
            message={errorMessage(documents.error)}
            onRetry={() => void documents.refetch()}
          />
        ) : rows.length === 0 ? (
          <div className="py-12 text-center">
            <FileText className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-medium">No sources yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload a document or add a web page to get started.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Added</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="max-w-64 font-medium">
                    <span className="block truncate" title={documentName(doc)}>
                      {documentName(doc)}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground uppercase">
                    {doc.file_type ?? ""}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={doc.status} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(doc.uploaded_at)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={replace.isPending || documentState(doc.status) === "working"}
                        onClick={() => {
                          setReplaceTarget(doc);
                          replaceInput.current?.click();
                        }}
                      >
                        <RefreshCw />
                        Replace
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeleteTarget(doc)}
                      >
                        <Trash2 />
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <input
        ref={replaceInput}
        type="file"
        className="hidden"
        aria-label="Choose a replacement file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file && replaceTarget) replace.mutate({ id: replaceTarget.id, file });
          setReplaceTarget(null);
        }}
      />

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this source?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ? `"${documentName(deleteTarget)}"` : "This source"} will be removed and
              the chatbot will stop using it. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleteTarget) remove.mutate(deleteTarget.id);
              }}
            >
              {remove.isPending ? <Loader2 className="animate-spin" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
