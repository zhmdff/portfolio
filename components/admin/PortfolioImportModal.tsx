"use client";

import { useMemo, useRef, useState } from "react";
import { useAuth } from "@zhmdff/auth-react";
import {
  ImportPortfolioResult,
  exportPortfolioJson,
  importPortfolioJson,
} from "@/lib/portfolio-api";
import {
  AdminButton,
  AlertBanner,
  FormField,
  TextArea,
} from "@/components/admin/AdminFormControls";
import AdminModal from "@/components/admin/AdminModal";

export interface PortfolioImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => Promise<void>;
}

interface ParsedPreview {
  payload: unknown;
  total: number;
  webCount: number;
  softwareCount: number;
  packageCount: number;
  error?: string;
}

function parseImportPreview(raw: string): ParsedPreview | null {
  if (!raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    let list: unknown[] | null = null;

    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      const itemsKey = Object.keys(obj).find((k) => k.toLowerCase() === "items");
      if (itemsKey && Array.isArray(obj[itemsKey])) {
        list = obj[itemsKey] as unknown[];
      }
    }

    if (!list) {
      return {
        payload: null,
        total: 0,
        webCount: 0,
        softwareCount: 0,
        packageCount: 0,
        error: "Expected a JSON array of items or an object with an 'Items' array.",
      };
    }

    let webCount = 0;
    let softwareCount = 0;
    let packageCount = 0;
    for (const entry of list) {
      if (entry && typeof entry === "object") {
        const obj = entry as Record<string, unknown>;
        const kindKey = Object.keys(obj).find((k) => k.toLowerCase() === "kind");
        const kindVal = kindKey ? String(obj[kindKey] ?? "Web").toLowerCase() : "web";
        if (kindVal === "software") softwareCount++;
        else if (kindVal === "package") packageCount++;
        else webCount++;
      } else {
        webCount++;
      }
    }

    return {
      payload: parsed,
      total: list.length,
      webCount,
      softwareCount,
      packageCount,
    };
  } catch (err) {
    return {
      payload: null,
      total: 0,
      webCount: 0,
      softwareCount: 0,
      packageCount: 0,
      error: err instanceof Error ? err.message : "Invalid JSON.",
    };
  }
}

export default function PortfolioImportModal({
  open,
  onClose,
  onImported,
}: PortfolioImportModalProps) {
  const { fetch: authFetch } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [importText, setImportText] = useState("");
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [deleteMissing, setDeleteMissing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportPortfolioResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importErrorsList, setImportErrorsList] = useState<string[]>([]);

  const preview = useMemo(() => parseImportPreview(importText), [importText]);

  const handleExport = async () => {
    setExportError(null);
    setExporting(true);
    try {
      const data = await exportPortfolioJson(authFetch);
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "portfolio-items.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Failed to export JSON.");
    } finally {
      setExporting(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImportResult(null);
    setImportError(null);
    setImportErrorsList([]);
    try {
      const text = await file.text();
      setImportText(text);
      setSelectedFileName(file.name);
    } catch {
      setImportError("Could not read the selected file.");
    }
  };

  const handleRunImport = async () => {
    if (!preview || preview.error || preview.payload === null) return;

    if (deleteMissing) {
      if (
        !confirm(
          "Replace mode is enabled. Any existing portfolio items whose slugs are not in this JSON will be permanently deleted (along with their uploaded files). Continue?"
        )
      ) {
        return;
      }
    }

    setImporting(true);
    setImportResult(null);
    setImportError(null);
    setImportErrorsList([]);
    try {
      const result = await importPortfolioJson(authFetch, preview.payload, deleteMissing);
      setImportResult(result);
      await onImported();
    } catch (err) {
      const maybeObj = err as Error & { errors?: string[] };
      setImportError(maybeObj instanceof Error ? maybeObj.message : "Import failed.");
      if (Array.isArray(maybeObj?.errors)) {
        setImportErrorsList(maybeObj.errors);
      }
    } finally {
      setImporting(false);
    }
  };

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      title="Import / Export JSON"
      description="Upserts items by slug in a single transaction. Existing cover images, uploaded files, and download counts are preserved on matching slugs."
      maxWidth="lg"
      headerActions={
        <AdminButton
          variant="secondary"
          size="sm"
          onClick={() => void handleExport()}
          disabled={exporting}
        >
          {exporting ? "Exporting..." : "Export JSON"}
        </AdminButton>
      }
      footer={
        <>
          <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={deleteMissing}
              onChange={(e) => setDeleteMissing(e.target.checked)}
              className="cursor-pointer"
            />
            <span>Replace mode (delete items not in JSON)</span>
          </label>

          <div className="flex items-center gap-2 ml-auto">
            <AdminButton variant="ghost" size="sm" onClick={onClose}>
              Close
            </AdminButton>
            <AdminButton
              variant="primary"
              size="sm"
              onClick={() => void handleRunImport()}
              disabled={importing || !preview || Boolean(preview.error) || preview.total === 0}
            >
              {importing ? "Importing..." : "Run Import"}
            </AdminButton>
          </div>
        </>
      }
    >
      {exportError && (
        <AlertBanner variant="error" title="Export failed">
          {exportError}
        </AlertBanner>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-foreground/[0.02] px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-foreground">Load from JSON file</p>
          <p className="text-[11px] font-mono text-muted truncate mt-0.5">
            {selectedFileName ?? "No file selected"}
          </p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleFileSelected(e)}
            className="sr-only"
          />
          <AdminButton
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            Choose File
          </AdminButton>
        </div>
      </div>

      <FormField
        id="portfolio-import-json"
        label="JSON Payload"
        meta={
          importText ? (
            <button
              type="button"
              onClick={() => {
                setImportText("");
                setSelectedFileName(null);
                setImportResult(null);
                setImportError(null);
                setImportErrorsList([]);
              }}
              className="underline hover:text-foreground transition-colors cursor-pointer"
            >
              Clear
            </button>
          ) : undefined
        }
      >
        <TextArea
          id="portfolio-import-json"
          value={importText}
          onChange={(e) => {
            setImportText(e.target.value);
            setImportResult(null);
            setImportError(null);
            setImportErrorsList([]);
          }}
          rows={10}
          placeholder='[ { "Slug": "my-project", "Kind": "Web", ... } ]'
          className="font-mono text-xs"
          invalid={Boolean(preview?.error)}
        />
      </FormField>

      {preview && (
        <AlertBanner variant={preview.error ? "error" : "info"}>
          {preview.error ? (
            <span>Parse error: {preview.error}</span>
          ) : (
            <span className="font-mono">
              Ready: {preview.total} item{preview.total === 1 ? "" : "s"} — Web:{" "}
              {preview.webCount}, Software: {preview.softwareCount}, Package:{" "}
              {preview.packageCount}
            </span>
          )}
        </AlertBanner>
      )}

      {importResult && (
        <AlertBanner variant="info" title="Import complete">
          <span className="font-mono">
            Created: {importResult.Created} · Updated: {importResult.Updated} · Deleted:{" "}
            {importResult.Deleted} · Total: {importResult.Total}
          </span>
        </AlertBanner>
      )}

      {importError && (
        <AlertBanner variant="error" title="Import failed">
          <p>{importError}</p>
          {importErrorsList.length > 1 && (
            <ul className="list-disc pl-5 mt-1.5 space-y-0.5 font-mono">
              {importErrorsList.map((errMsg, i) => (
                <li key={i}>{errMsg}</li>
              ))}
            </ul>
          )}
        </AlertBanner>
      )}
    </AdminModal>
  );
}
