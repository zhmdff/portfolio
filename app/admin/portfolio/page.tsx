"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@zhmdff/auth-react";
import {
  fetchAdminPortfolioList,
  deletePortfolioItem,
  reorderPortfolioItems,
  updatePortfolioItem,
  pinPortfolioItem,
  exportPortfolioJson,
  importPortfolioJson,
  ImportPortfolioResult,
  PortfolioAdminItem,
} from "@/lib/portfolio-api";
import AdminHeader from "@/components/admin/AdminHeader";

interface ParsedPreview {
  payload: unknown;
  total: number;
  webCount: number;
  softwareCount: number;
  packageCount: number;
  embeddedDeleteMissing?: boolean;
  error?: string;
}

function parseImportPreview(raw: string): ParsedPreview | null {
  if (!raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    let list: unknown[] | null = null;
    let embeddedDeleteMissing: boolean | undefined;

    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      const itemsKey = Object.keys(obj).find((k) => k.toLowerCase() === "items");
      const deleteKey = Object.keys(obj).find((k) => k.toLowerCase() === "deletemissing");
      if (itemsKey && Array.isArray(obj[itemsKey])) {
        list = obj[itemsKey] as unknown[];
      }
      if (deleteKey && typeof obj[deleteKey] === "boolean") {
        embeddedDeleteMissing = obj[deleteKey] as boolean;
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
      embeddedDeleteMissing,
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

export default function AdminPortfolioListPage() {
  const { fetch: authFetch } = useAuth();
  const [items, setItems] = useState<PortfolioAdminItem[]>([]);
  const [pinnedWebCount, setPinnedWebCount] = useState(0);
  const [pinnedSoftwareCount, setPinnedSoftwareCount] = useState(0);
  const [pinnedPackageCount, setPinnedPackageCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "visible" | "hidden">("all");
  const [kindFilter, setKindFilter] = useState<"All" | "Web" | "Software" | "Package">("All");
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [deleteMissing, setDeleteMissing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportPortfolioResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importErrorsList, setImportErrorsList] = useState<string[]>([]);

  const preview = useMemo(() => parseImportPreview(importText), [importText]);
  const isFiltered = visibilityFilter !== "all" || kindFilter !== "All";
  const visibleCount = useMemo(() => items.filter((item) => item.Published).length, [items]);
  const hiddenCount = items.length - visibleCount;
  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        if (visibilityFilter === "visible" && !item.Published) return false;
        if (visibilityFilter === "hidden" && item.Published) return false;
        if (kindFilter !== "All" && item.Kind !== kindFilter) return false;
        return true;
      }),
    [items, visibilityFilter, kindFilter]
  );

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminPortfolioList(authFetch);
      setItems(res.Items);
      setPinnedWebCount(res.PinnedWebCount);
      setPinnedSoftwareCount(res.PinnedSoftwareCount);
      setPinnedPackageCount(res.PinnedPackageCount ?? 0);
    } catch (e) {
      console.error("Failed to load portfolio items", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this portfolio item? This cannot be undone.")) return;
    await deletePortfolioItem(authFetch, id);
    await load();
  };

  const handleTogglePublished = async (item: PortfolioAdminItem) => {
    setTogglingId(item.Id);
    try {
      await updatePortfolioItem(authFetch, item.Id, {
        Slug: item.Slug,
        Published: !item.Published,
        PinnedWeb: item.PinnedWeb,
        PinnedSoftware: item.PinnedSoftware,
        PinnedPackage: item.PinnedPackage,
        Name: item.Name,
        NameEn: item.NameEn,
        Subtitle: item.Subtitle,
        SubtitleEn: item.SubtitleEn,
        Description: item.Description,
        DescriptionEn: item.DescriptionEn,
        TechnicalDetails: item.TechnicalDetails,
        TechnicalDetailsEn: item.TechnicalDetailsEn,
        Tags: item.Tags,
        Url: item.Url,
        GithubUrl: item.GithubUrl,
        Version: item.Version,
        Platform: item.Platform,
        Kind: item.Kind,
        DownloadLinks: item.DownloadLinks ?? [],
      });
      await load();
    } finally {
      setTogglingId(null);
    }
  };

  const handleTogglePin = async (item: PortfolioAdminItem, type: "web" | "software" | "package") => {
    const nextWeb = type === "web" ? !item.PinnedWeb : item.PinnedWeb;
    const nextSoft = type === "software" ? !item.PinnedSoftware : item.PinnedSoftware;
    const nextPkg = type === "package" ? !item.PinnedPackage : item.PinnedPackage;

    if (type === "web" && nextWeb && pinnedWebCount >= 3) {
      if (!confirm("3 Web items are already pinned. Pinning this will mean more than 3 are pinned (only 3 will show on showcase). Proceed?")) {
        return;
      }
    }
    if (type === "software" && nextSoft && pinnedSoftwareCount >= 3) {
      if (!confirm("3 Software items are already pinned. Pinning this will mean more than 3 are pinned (only 3 will show on showcase). Proceed?")) {
        return;
      }
    }
    if (type === "package" && nextPkg && pinnedPackageCount >= 3) {
      if (!confirm("3 Package items are already pinned. Pinning this will mean more than 3 are pinned (only 3 will show on showcase). Proceed?")) {
        return;
      }
    }

    await pinPortfolioItem(authFetch, item.Id, nextWeb, nextSoft, nextPkg);
    await load();
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await exportPortfolioJson(authFetch);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "portfolio-items.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to export JSON.");
    } finally {
      setExporting(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportResult(null);
    setImportError(null);
    setImportErrorsList([]);
    try {
      const text = await file.text();
      setImportText(text);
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
      await load();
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

  const move = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    const reordered = [...items];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setItems(reordered);

    await reorderPortfolioItems(
      authFetch,
      reordered.map((item, i) => ({ Id: item.Id, SortOrder: i }))
    );
  };

  if (loading) return <div className="p-8 text-sm opacity-60">Loading...</div>;

  return (
    <div className="max-w-5xl mx-auto p-8 space-y-6">
      <AdminHeader
        title="Portfolio Items"
        actions={
          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="border border-foreground/20 px-4 py-2 text-xs uppercase tracking-widest hover:border-foreground hover:bg-foreground hover:text-background transition-colors disabled:opacity-40 cursor-pointer"
            >
              {exporting ? "Exporting..." : "Export JSON"}
            </button>
            <button
              type="button"
              onClick={() => setImportOpen((prev) => !prev)}
              className={`border px-4 py-2 text-xs uppercase tracking-widest transition-colors cursor-pointer ${
                importOpen
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/20 hover:border-foreground hover:bg-foreground hover:text-background"
              }`}
            >
              Import JSON
            </button>
            <Link href="/admin/portfolio/new" className="btn-geometric px-4 py-2 text-xs uppercase tracking-widest">
              + New Item
            </Link>
          </div>
        }
      />

      {importOpen && (
        <section className="border border-foreground/20 bg-background p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs uppercase tracking-widest font-medium">Bulk JSON Import</h2>
              <p className="text-xs opacity-60 mt-1">
                Upserts items by slug in a single transaction. Existing cover images, uploaded files, and download counts are preserved on matching slugs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="text-xs uppercase tracking-widest opacity-50 hover:opacity-100 cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-widest opacity-60">
              Select JSON file
            </label>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelected}
              className="block w-full text-xs border border-foreground/20 px-3 py-2 bg-transparent cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-widest opacity-60">
              Or paste / edit JSON
            </label>
            <textarea
              value={importText}
              onChange={(e) => {
                setImportText(e.target.value);
                setImportResult(null);
                setImportError(null);
                setImportErrorsList([]);
              }}
              rows={10}
              placeholder='[ { "Slug": "my-project", "Kind": "Web", ... } ]'
              className="w-full border border-foreground/20 bg-transparent px-3 py-2 text-xs font-mono focus:outline-none focus:border-foreground/60 transition-colors"
            />
          </div>

          {preview && (
            <div className="text-xs border border-foreground/10 px-3 py-2">
              {preview.error ? (
                <span className="text-foreground font-medium">Parse error: {preview.error}</span>
              ) : (
                <span className="opacity-80 font-mono">
                  Ready: {preview.total} item{preview.total === 1 ? "" : "s"} — Web: {preview.webCount}, Software: {preview.softwareCount}, Package: {preview.packageCount}
                </span>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-foreground/10">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={deleteMissing}
                onChange={(e) => setDeleteMissing(e.target.checked)}
              />
              <span>Replace mode (delete existing items not in JSON)</span>
            </label>

            <button
              type="button"
              onClick={handleRunImport}
              disabled={importing || !preview || !!preview.error || preview.total === 0}
              className="btn-geometric px-6 py-2.5 text-xs uppercase tracking-widest disabled:opacity-40 cursor-pointer"
            >
              {importing ? "Importing..." : "Run Import"}
            </button>
          </div>

          {importResult && (
            <div className="border border-foreground/30 bg-foreground/5 px-4 py-3 text-xs font-mono">
              Created: {importResult.Created} · Updated: {importResult.Updated} · Deleted: {importResult.Deleted} · Total: {importResult.Total}
            </div>
          )}

          {importError && (
            <div className="border border-foreground/40 bg-foreground/5 px-4 py-3 text-xs space-y-1">
              <div className="font-medium">Import error: {importError}</div>
              {importErrorsList.length > 1 && (
                <ul className="list-disc pl-5 space-y-0.5 opacity-80 font-mono">
                  {importErrorsList.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      {/* Pin count status & warnings */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <div className="border border-foreground/10 px-3 py-1.5 flex items-center gap-2">
          <span className="opacity-60">Pinned Web:</span>
          <span className={`font-mono font-medium ${pinnedWebCount > 3 ? "underline" : ""}`}>
            {pinnedWebCount}/3
          </span>
          {pinnedWebCount >= 3 && <span className="opacity-70">⚠ Max capacity</span>}
        </div>
        <div className="border border-foreground/10 px-3 py-1.5 flex items-center gap-2">
          <span className="opacity-60">Pinned Software:</span>
          <span className={`font-mono font-medium ${pinnedSoftwareCount > 3 ? "underline" : ""}`}>
            {pinnedSoftwareCount}/3
          </span>
          {pinnedSoftwareCount >= 3 && <span className="opacity-70">⚠ Max capacity</span>}
        </div>
        <div className="border border-foreground/10 px-3 py-1.5 flex items-center gap-2">
          <span className="opacity-60">Pinned Package:</span>
          <span className={`font-mono font-medium ${pinnedPackageCount > 3 ? "underline" : ""}`}>
            {pinnedPackageCount}/3
          </span>
          {pinnedPackageCount >= 3 && <span className="opacity-70">⚠ Max capacity</span>}
        </div>
      </div>

      {/* Visibility & Kind filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {([
            { value: "all", label: "All", count: items.length },
            { value: "visible", label: "Visible", count: visibleCount },
            { value: "hidden", label: "Hidden", count: hiddenCount },
          ] as const).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setVisibilityFilter(opt.value)}
              className={`border px-3 py-1.5 uppercase tracking-widest transition-colors cursor-pointer ${
                visibilityFilter === opt.value
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/20 opacity-70 hover:opacity-100 hover:border-foreground/50"
              }`}
            >
              {opt.label} <span className="font-mono opacity-80">({opt.count})</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["All", "Web", "Software", "Package"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => setKindFilter(kind)}
              className={`border px-3 py-1.5 uppercase tracking-widest transition-colors cursor-pointer ${
                kindFilter === kind
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/20 opacity-70 hover:opacity-100 hover:border-foreground/50"
              }`}
            >
              {kind}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b border-foreground/10 opacity-60 text-xs uppercase tracking-wider">
              <th className="py-3">Name</th>
              <th>Kind</th>
              <th>Status</th>
              <th>Pin Web</th>
              <th>Pin Soft</th>
              <th>Pin Pkg</th>
              <th>Links</th>
              <th>Downloads</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-xs uppercase tracking-widest opacity-50">
                  No portfolio items match the current filters.
                </td>
              </tr>
            ) : (
              filteredItems.map((item, index) => (
                <tr
                  key={item.Id}
                  className={`border-b border-foreground/5 hover:bg-foreground/[0.02] transition-colors ${
                    !item.Published ? "opacity-55" : ""
                  }`}
                >
                  <td className="py-3">
                    <div className="font-medium">{item.NameEn || item.Name}</div>
                    <div className="text-xs opacity-40 font-mono">/{item.Slug}</div>
                  </td>
                  <td>
                    <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 border border-foreground/20">
                      {item.Kind || (item.FileName ? "Software" : "Web")}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`text-xs px-2 py-1 border ${
                        item.Published
                          ? "border-foreground/20 bg-foreground/10"
                          : "border-foreground/10 opacity-60 line-through"
                      }`}
                    >
                      {item.Published ? "Visible" : "Hidden"}
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => handleTogglePin(item, "web")}
                      title={item.PinnedWeb ? "Unpin from Web Showcase" : "Pin to Web Showcase"}
                      className={`text-xs px-2 py-1 border transition-colors ${
                        item.PinnedWeb
                          ? "border-foreground bg-foreground text-background font-medium"
                          : "border-foreground/20 opacity-50 hover:opacity-100"
                      }`}
                    >
                      {item.PinnedWeb ? "★ Pinned" : "☆ Pin"}
                    </button>
                  </td>
                  <td>
                    <button
                      onClick={() => handleTogglePin(item, "software")}
                      title={item.PinnedSoftware ? "Unpin from Software Showcase" : "Pin to Software Showcase"}
                      className={`text-xs px-2 py-1 border transition-colors ${
                        item.PinnedSoftware
                          ? "border-foreground bg-foreground text-background font-medium"
                          : "border-foreground/20 opacity-50 hover:opacity-100"
                      }`}
                    >
                      {item.PinnedSoftware ? "★ Pinned" : "☆ Pin"}
                    </button>
                  </td>
                  <td>
                    <button
                      onClick={() => handleTogglePin(item, "package")}
                      title={item.PinnedPackage ? "Unpin from Packages Showcase" : "Pin to Packages Showcase"}
                      className={`text-xs px-2 py-1 border transition-colors ${
                        item.PinnedPackage
                          ? "border-foreground bg-foreground text-background font-medium"
                          : "border-foreground/20 opacity-50 hover:opacity-100"
                      }`}
                    >
                      {item.PinnedPackage ? "★ Pinned" : "☆ Pin"}
                    </button>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      {item.Url && (
                        <a
                          href={item.Url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs underline opacity-60 hover:opacity-100"
                          title={item.Url}
                        >
                          Demo
                        </a>
                      )}
                      {item.GithubUrl && (
                        <a
                          href={item.GithubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs underline opacity-60 hover:opacity-100 flex items-center gap-1"
                          title={item.GithubUrl}
                        >
                          GitHub
                        </a>
                      )}
                      {!item.Url && !item.GithubUrl && <span className="text-xs opacity-20">—</span>}
                    </div>
                  </td>
                  <td>
                    <span className="text-xs font-mono opacity-70">
                      {item.DownloadCount}
                      {item.FileName && ` (${item.FileName})`}
                      {item.DownloadLinks && item.DownloadLinks.length > 0 && ` +${item.DownloadLinks.length} urls`}
                    </span>
                  </td>
                  <td className="flex gap-2 py-3 justify-end items-center">
                    <button
                      onClick={() => move(index, -1)}
                      disabled={isFiltered || index === 0}
                      title={isFiltered ? "Clear filters to reorder" : "Move up"}
                      className="disabled:opacity-20 px-1 hover:opacity-100"
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => move(index, 1)}
                      disabled={isFiltered || index === filteredItems.length - 1}
                      title={isFiltered ? "Clear filters to reorder" : "Move down"}
                      className="disabled:opacity-20 px-1 hover:opacity-100"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePublished(item)}
                      disabled={togglingId === item.Id}
                      title={item.Published ? "Hide from public site" : "Show on public site"}
                      className="text-xs border border-foreground/20 px-2.5 py-1 hover:border-foreground hover:bg-foreground hover:text-background transition-colors disabled:opacity-40 cursor-pointer ml-2"
                    >
                      {togglingId === item.Id ? "..." : item.Published ? "Hide" : "Show"}
                    </button>
                    <Link href={`/admin/portfolio/${item.Id}/edit`} className="text-xs underline opacity-80 hover:opacity-100 ml-1">
                      Edit
                    </Link>
                    <button onClick={() => handleDelete(item.Id)} className="text-xs text-red-500 underline ml-1">
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
