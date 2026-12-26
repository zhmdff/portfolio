"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@zhmdff/auth-react";
import AdminHeader from "@/components/admin/AdminHeader";
import {
  AdminButton,
  AlertBanner,
  TextInput,
} from "@/components/admin/AdminFormControls";
import DataTable, { DataTableColumn } from "@/components/admin/AdminTable";
import PortfolioImportModal from "@/components/admin/PortfolioImportModal";
import {
  PortfolioAdminItem,
  PortfolioKind,
  deletePortfolioItem,
  fetchAdminPortfolioList,
  imageUrl,
  pinPortfolioItem,
  reorderPortfolioItems,
  updatePortfolioItem,
} from "@/lib/portfolio-api";

type VisibilityFilter = "all" | "visible" | "hidden";
type KindFilter = "All" | PortfolioKind;

function getKindPinState(item: PortfolioAdminItem): {
  isPinned: boolean;
  label: string;
} {
  if (item.Kind === "Software") {
    return { isPinned: item.PinnedSoftware, label: "Software" };
  }
  if (item.Kind === "Package") {
    return { isPinned: item.PinnedPackage, label: "Package" };
  }
  return { isPinned: item.PinnedWeb, label: "Web" };
}

function getMonogram(item: PortfolioAdminItem): string {
  const source = (item.NameEn || item.Name || "?").trim();
  return source.slice(0, 2).toUpperCase();
}

export default function AdminPortfolioListPage() {
  const { fetch: authFetch } = useAuth();

  const [items, setItems] = useState<PortfolioAdminItem[]>([]);
  const [pinnedWebCount, setPinnedWebCount] = useState(0);
  const [pinnedSoftwareCount, setPinnedSoftwareCount] = useState(0);
  const [pinnedPackageCount, setPinnedPackageCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>("all");
  const [kindFilter, setKindFilter] = useState<KindFilter>("All");

  const [togglingPublishId, setTogglingPublishId] = useState<number | null>(null);
  const [togglingPinId, setTogglingPinId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const applyListResponse = useCallback(
    (res: {
      Items: PortfolioAdminItem[];
      PinnedWebCount: number;
      PinnedSoftwareCount: number;
      PinnedPackageCount?: number;
    }) => {
      setItems(res.Items);
      setPinnedWebCount(res.PinnedWebCount);
      setPinnedSoftwareCount(res.PinnedSoftwareCount);
      setPinnedPackageCount(res.PinnedPackageCount ?? 0);
    },
    []
  );

  const refreshList = useCallback(async () => {
    const res = await fetchAdminPortfolioList(authFetch);
    applyListResponse(res);
  }, [authFetch, applyListResponse]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchAdminPortfolioList(authFetch);
        if (!cancelled) {
          applyListResponse(res);
        }
      } catch (err) {
        if (!cancelled) {
          setActionError(
            err instanceof Error ? err.message : "Failed to load portfolio items."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authFetch, applyListResponse]);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const isFiltered =
    normalizedSearch.length > 0 ||
    visibilityFilter !== "all" ||
    kindFilter !== "All";

  const visibleCount = useMemo(
    () => items.filter((item) => item.Published).length,
    [items]
  );
  const hiddenCount = items.length - visibleCount;

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (visibilityFilter === "visible" && !item.Published) return false;
      if (visibilityFilter === "hidden" && item.Published) return false;
      if (kindFilter !== "All" && item.Kind !== kindFilter) return false;
      if (normalizedSearch) {
        const haystack = [item.Name, item.NameEn, item.Slug]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(normalizedSearch)) return false;
      }
      return true;
    });
  }, [items, visibilityFilter, kindFilter, normalizedSearch]);

  const clearFilters = () => {
    setSearchQuery("");
    setKindFilter("All");
    setVisibilityFilter("all");
  };

  const handleDelete = useCallback(
    async (item: PortfolioAdminItem) => {
      if (
        !confirm(
          `Delete "${item.NameEn || item.Name}"? This cannot be undone.`
        )
      ) {
        return;
      }
      setActionError(null);
      setDeletingId(item.Id);
      try {
        await deletePortfolioItem(authFetch, item.Id);
        await refreshList();
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : "Failed to delete portfolio item."
        );
      } finally {
        setDeletingId(null);
      }
    },
    [authFetch, refreshList]
  );

  const handleTogglePublished = useCallback(
    async (item: PortfolioAdminItem) => {
      setActionError(null);
      setTogglingPublishId(item.Id);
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
        await refreshList();
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : "Failed to update item visibility."
        );
      } finally {
        setTogglingPublishId(null);
      }
    },
    [authFetch, refreshList]
  );

  const handleTogglePin = useCallback(
    async (item: PortfolioAdminItem) => {
      const { isPinned, label } = getKindPinState(item);
      const nextPinned = !isPinned;
      const currentCount =
        item.Kind === "Software"
          ? pinnedSoftwareCount
          : item.Kind === "Package"
            ? pinnedPackageCount
            : pinnedWebCount;

      if (nextPinned && currentCount >= 3) {
        if (
          !confirm(
            `3 ${label} items are already pinned. Pinning this will mean more than 3 are pinned (only 3 will show on the showcase). Proceed?`
          )
        ) {
          return;
        }
      }

      const nextWeb = item.Kind === "Web" ? nextPinned : false;
      const nextSoft = item.Kind === "Software" ? nextPinned : false;
      const nextPkg = item.Kind === "Package" ? nextPinned : false;

      setActionError(null);
      setTogglingPinId(item.Id);
      try {
        await pinPortfolioItem(authFetch, item.Id, nextWeb, nextSoft, nextPkg);
        await refreshList();
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : "Failed to update showcase pin."
        );
      } finally {
        setTogglingPinId(null);
      }
    },
    [authFetch, refreshList, pinnedWebCount, pinnedSoftwareCount, pinnedPackageCount]
  );

  const move = useCallback(
    async (index: number, direction: -1 | 1) => {
      if (isFiltered || reordering) return;
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= items.length) return;

      const previous = items;
      const reordered = [...items];
      [reordered[index], reordered[targetIndex]] = [
        reordered[targetIndex],
        reordered[index],
      ];

      setActionError(null);
      setItems(reordered);
      setReordering(true);
      try {
        await reorderPortfolioItems(
          authFetch,
          reordered.map((entry, i) => ({ Id: entry.Id, SortOrder: i }))
        );
      } catch (err) {
        setItems(previous);
        setActionError(
          err instanceof Error ? err.message : "Failed to reorder portfolio items."
        );
      } finally {
        setReordering(false);
      }
    },
    [authFetch, isFiltered, items, reordering]
  );

  const columns: DataTableColumn<PortfolioAdminItem>[] = useMemo(
    () => [
      {
        key: "order",
        header: "Order",
        width: "72px",
        align: "center",
        cell: (_item, index) => (
          <div className="inline-flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => void move(index, -1)}
              disabled={isFiltered || reordering || index === 0}
              title={isFiltered ? "Clear filters to reorder" : "Move up"}
              aria-label="Move up"
              className="w-6 h-6 inline-flex items-center justify-center text-muted hover:text-foreground hover:bg-foreground/[0.06] transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => void move(index, 1)}
              disabled={
                isFiltered || reordering || index === filteredItems.length - 1
              }
              title={isFiltered ? "Clear filters to reorder" : "Move down"}
              aria-label="Move down"
              className="w-6 h-6 inline-flex items-center justify-center text-muted hover:text-foreground hover:bg-foreground/[0.06] transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
            >
              ↓
            </button>
          </div>
        ),
      },
      {
        key: "project",
        header: "Project",
        cellClassName: "min-w-[240px]",
        cell: (item) => {
          const thumb = imageUrl(item.Image);
          const metaParts: string[] = [];
          if (item.Url) metaParts.push("Live");
          if (item.GithubUrl) metaParts.push("GitHub");
          if (item.DownloadCount > 0) metaParts.push(`${item.DownloadCount} dl`);

          return (
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href={`/admin/portfolio/${item.Id}/edit`}
                className="relative w-12 h-8 border border-border bg-foreground/[0.03] overflow-hidden shrink-0 flex items-center justify-center"
                tabIndex={-1}
                aria-hidden="true"
              >
                {thumb ? (
                  <Image
                    src={thumb}
                    alt={item.NameEn || item.Name}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <span className="text-[10px] font-mono text-muted">
                    {getMonogram(item)}
                  </span>
                )}
              </Link>

              <div className="min-w-0">
                <Link
                  href={`/admin/portfolio/${item.Id}/edit`}
                  className="block font-medium text-foreground hover:underline truncate"
                >
                  {item.NameEn || item.Name}
                </Link>
                <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-mono text-muted truncate">
                  <span className="truncate">/{item.Slug}</span>
                  {metaParts.map((part) => (
                    <span key={part} className="shrink-0">
                      · {part}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        key: "kind",
        header: "Kind",
        width: "104px",
        cell: (item) => (
          <span className="inline-flex items-center border border-border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-muted">
            {item.Kind || "Web"}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        width: "112px",
        cell: (item) => {
          const busy = togglingPublishId === item.Id;
          return (
            <button
              type="button"
              onClick={() => void handleTogglePublished(item)}
              disabled={busy}
              title={
                item.Published
                  ? "Click to hide from public site"
                  : "Click to publish on public site"
              }
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                item.Published
                  ? "border-foreground/30 bg-foreground/[0.06] text-foreground hover:border-foreground"
                  : "border-border bg-transparent text-muted hover:border-foreground/50 hover:text-foreground"
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block w-1.5 h-1.5 rounded-full ${
                  item.Published ? "bg-foreground" : "bg-muted/60"
                }`}
              />
              {busy ? "..." : item.Published ? "Visible" : "Hidden"}
            </button>
          );
        },
      },
      {
        key: "showcase",
        header: "Showcase",
        width: "116px",
        cell: (item) => {
          const { isPinned, label } = getKindPinState(item);
          const busy = togglingPinId === item.Id;
          return (
            <button
              type="button"
              onClick={() => void handleTogglePin(item)}
              disabled={busy}
              title={
                isPinned
                  ? `Unpin from ${label} Showcase`
                  : `Pin to ${label} Showcase`
              }
              className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap ${
                isPinned
                  ? "border-foreground bg-foreground text-background hover:bg-foreground/90"
                  : "border-border bg-transparent text-muted hover:border-foreground/50 hover:text-foreground"
              }`}
            >
              {busy ? "..." : isPinned ? "★ Pinned" : "☆ Pin"}
            </button>
          );
        },
      },
      {
        key: "actions",
        header: "Actions",
        width: "120px",
        align: "right",
        cell: (item) => {
          const busy = deletingId === item.Id;
          return (
            <div className="inline-flex items-center justify-end gap-3 text-xs">
              <Link
                href={`/admin/portfolio/${item.Id}/edit`}
                className="text-foreground hover:underline font-medium"
              >
                Edit
              </Link>
              <button
                type="button"
                onClick={() => void handleDelete(item)}
                disabled={busy}
                className="text-error hover:underline cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {busy ? "..." : "Delete"}
              </button>
            </div>
          );
        },
      },
    ],
    [
      deletingId,
      filteredItems.length,
      handleDelete,
      handleTogglePin,
      handleTogglePublished,
      isFiltered,
      move,
      reordering,
      togglingPinId,
      togglingPublishId,
    ]
  );

  const summaryCards = [
    {
      label: "Total Items",
      value: String(items.length),
      meta: `${visibleCount} visible · ${hiddenCount} hidden`,
      warning: false,
    },
    {
      label: "Web Showcase",
      value: `${pinnedWebCount} / 3`,
      meta: pinnedWebCount > 3 ? "Exceeds limit" : "Homepage slots",
      warning: pinnedWebCount > 3,
    },
    {
      label: "Software Showcase",
      value: `${pinnedSoftwareCount} / 3`,
      meta: pinnedSoftwareCount > 3 ? "Exceeds limit" : "Homepage slots",
      warning: pinnedSoftwareCount > 3,
    },
    {
      label: "Package Showcase",
      value: `${pinnedPackageCount} / 3`,
      meta: pinnedPackageCount > 3 ? "Exceeds limit" : "Homepage slots",
      warning: pinnedPackageCount > 3,
    },
  ];

  const toolbar = (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="relative w-full lg:max-w-xs">
        <TextInput
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or slug..."
          aria-label="Search portfolio items"
          className="pr-8"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 inline-flex items-center justify-center text-muted hover:text-foreground cursor-pointer"
          >
            ×
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Filter by kind"
          className="inline-flex border border-border p-0.5"
        >
          {(["All", "Web", "Software", "Package"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => setKindFilter(kind)}
              className={`px-2.5 py-1 text-[11px] uppercase tracking-widest transition-colors cursor-pointer ${
                kindFilter === kind
                  ? "bg-foreground text-background font-medium"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {kind}
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label="Filter by visibility"
          className="inline-flex border border-border p-0.5"
        >
          {(
            [
              { value: "all", label: "All" },
              { value: "visible", label: "Visible" },
              { value: "hidden", label: "Hidden" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setVisibilityFilter(opt.value)}
              className={`px-2.5 py-1 text-[11px] uppercase tracking-widest transition-colors cursor-pointer ${
                visibilityFilter === opt.value
                  ? "bg-foreground text-background font-medium"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="font-mono">
        Showing {filteredItems.length} of {items.length} items
      </span>
      <div className="flex items-center gap-3">
        {isFiltered ? (
          <>
            <span>Clear filters to reorder</span>
            <button
              type="button"
              onClick={clearFilters}
              className="underline text-foreground hover:opacity-80 cursor-pointer"
            >
              Clear filters
            </button>
          </>
        ) : (
          <span>Use ↑ ↓ to change display order</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto p-6 sm:p-8 space-y-6">
      <AdminHeader
        title="Portfolio"
        subtitle="Manage items, visibility, homepage showcase pins, and display order."
        actions={
          <div className="flex items-center flex-wrap gap-2">
            <AdminButton
              variant="secondary"
              size="sm"
              onClick={() => setImportOpen(true)}
            >
              Import / Export
            </AdminButton>
            <Link
              href="/admin/portfolio/new"
              className="inline-flex items-center justify-center border border-foreground bg-foreground text-background hover:bg-foreground/90 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] font-medium transition-colors"
            >
              + New Item
            </Link>
          </div>
        }
      />

      {/* Compact Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border border-border bg-background">
        {summaryCards.map((card, index) => (
          <div
            key={card.label}
            className={`px-4 py-3.5 space-y-1 ${
              index < 2 ? "border-b sm:border-b-0 border-border" : ""
            } ${index % 2 === 0 ? "border-r border-border" : ""} ${
              index < 3 ? "sm:border-r sm:border-border" : "sm:border-r-0"
            }`}
          >
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted">
              {card.label}
            </p>
            <p
              className={`text-xl font-light font-mono tracking-tight ${
                card.warning ? "text-warning" : "text-foreground"
              }`}
            >
              {loading ? "—" : card.value}
            </p>
            <p
              className={`text-[11px] ${
                card.warning ? "text-warning" : "text-muted"
              }`}
            >
              {card.meta}
            </p>
          </div>
        ))}
      </div>

      {actionError && (
        <AlertBanner variant="error" title="Error">
          {actionError}
        </AlertBanner>
      )}

      <DataTable
        columns={columns}
        data={filteredItems}
        getRowKey={(item) => item.Id}
        rowClassName={(item) => (!item.Published ? "opacity-70" : "")}
        loading={loading}
        toolbar={toolbar}
        footer={!loading ? footer : undefined}
        emptyState={
          items.length === 0
            ? {
                title: "No portfolio items yet",
                description:
                  "Create your first project or bulk import items from JSON.",
                action: (
                  <Link
                    href="/admin/portfolio/new"
                    className="inline-flex items-center justify-center border border-foreground bg-foreground text-background hover:bg-foreground/90 px-4 py-2 text-xs uppercase tracking-[0.16em] font-medium transition-colors"
                  >
                    + New Item
                  </Link>
                ),
              }
            : {
                title: "No matching items",
                description: "Try adjusting your search query or filters.",
                action: (
                  <AdminButton
                    variant="secondary"
                    size="sm"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </AdminButton>
                ),
              }
        }
      />

      <PortfolioImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={refreshList}
      />
    </div>
  );
}
