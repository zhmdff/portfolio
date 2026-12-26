"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@zhmdff/auth-react";
import AdminHeader from "@/components/admin/AdminHeader";
import { AdminButton, AlertBanner } from "@/components/admin/AdminFormControls";
import PortfolioForm from "@/components/admin/PortfolioForm";
import {
  PortfolioAdminItem,
  UpsertPortfolioItemRequest,
  deletePortfolioItem,
  fetchAdminPortfolioItem,
  updatePortfolioItem,
  uploadPortfolioFile,
  uploadPortfolioImage,
} from "@/lib/portfolio-api";

export default function EditPortfolioItemPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { fetch: authFetch } = useAuth();
  const id = Number(params.id);
  const isValidId = Number.isInteger(id) && id > 0;

  const [item, setItem] = useState<PortfolioAdminItem | null>(null);
  const [loading, setLoading] = useState(isValidId);
  const [loadError, setLoadError] = useState<string | null>(
    isValidId ? null : "Invalid portfolio item ID."
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isValidId) return;

    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await fetchAdminPortfolioItem(authFetch, id);
        if (!cancelled) {
          setItem(data);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load portfolio item."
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
  }, [authFetch, id, isValidId]);

  const handleSubmit = async (
    values: UpsertPortfolioItemRequest,
    options: { stay: boolean }
  ) => {
    setActionError(null);
    setSaveMessage(null);
    const updated = await updatePortfolioItem(authFetch, id, values);
    if (options.stay) {
      setItem(updated);
      setSaveMessage("Changes saved.");
    } else {
      router.push("/admin/portfolio");
    }
  };

  const handleUploadImage = async (file: File) => {
    const updated = await uploadPortfolioImage(authFetch, id, file);
    setItem((prev) =>
      prev
        ? {
            ...prev,
            Image: updated.Image,
            FileName: updated.FileName,
            DownloadCount: updated.DownloadCount,
          }
        : updated
    );
  };

  const handleUploadFile = async (file: File) => {
    const updated = await uploadPortfolioFile(authFetch, id, file);
    setItem((prev) =>
      prev
        ? {
            ...prev,
            Image: updated.Image,
            FileName: updated.FileName,
            DownloadCount: updated.DownloadCount,
          }
        : updated
    );
  };

  const handleDelete = async () => {
    if (!confirm("Delete this portfolio item? This cannot be undone.")) return;
    setActionError(null);
    setDeleting(true);
    try {
      await deletePortfolioItem(authFetch, id);
      router.push("/admin/portfolio");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete portfolio item."
      );
      setDeleting(false);
    }
  };

  const breadcrumb = [
    { label: "Home", href: "/" },
    { label: "Admin" },
    { label: "Portfolio", href: "/admin/portfolio" },
    { label: "Edit" },
  ];

  const backAction = (
    <Link
      href="/admin/portfolio"
      className="inline-flex items-center justify-center border border-border px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-foreground hover:border-foreground hover:bg-foreground hover:text-background transition-colors"
    >
      ← Back
    </Link>
  );

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6 sm:p-8">
        <AdminHeader title="Edit Portfolio Item" breadcrumb={breadcrumb} actions={backAction} />
        <p className="text-sm text-muted">Loading portfolio item...</p>
      </div>
    );
  }

  if (loadError || !item) {
    return (
      <div className="max-w-5xl mx-auto p-6 sm:p-8 space-y-6">
        <AdminHeader title="Edit Portfolio Item" breadcrumb={breadcrumb} actions={backAction} />
        <AlertBanner variant="error" title="Could not load item">
          {loadError ?? "Portfolio item not found."}
        </AlertBanner>
        <Link
          href="/admin/portfolio"
          className="inline-flex items-center border border-border px-4 py-2 text-xs uppercase tracking-[0.16em] text-foreground hover:border-foreground hover:bg-foreground hover:text-background transition-colors"
        >
          ← Back to Portfolio
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 sm:p-8 space-y-6">
      <AdminHeader
        title={item.NameEn || item.Name}
        subtitle={`/${item.Slug} · ${item.Kind}`}
        breadcrumb={breadcrumb}
        actions={
          <div className="flex items-center flex-wrap gap-2">
            {backAction}
            {item.Published && (
              <Link
                href={`/projects/${item.Slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center border border-border px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-foreground hover:border-foreground hover:bg-foreground hover:text-background transition-colors"
              >
                View Live ↗
              </Link>
            )}
            <AdminButton
              variant="danger"
              size="sm"
              disabled={deleting}
              onClick={() => void handleDelete()}
            >
              {deleting ? "Deleting..." : "Delete"}
            </AdminButton>
          </div>
        }
      />

      {saveMessage && (
        <AlertBanner variant="info">{saveMessage}</AlertBanner>
      )}

      {actionError && (
        <AlertBanner variant="error" title="Action failed">
          {actionError}
        </AlertBanner>
      )}

      <PortfolioForm
        key={item.Id}
        initialValues={item}
        onSubmit={handleSubmit}
        submitLabel="Save Changes"
        cancelHref="/admin/portfolio"
        media={{
          itemId: item.Id,
          image: item.Image,
          fileName: item.FileName,
          downloadCount: item.DownloadCount,
          onUploadImage: handleUploadImage,
          onUploadFile: handleUploadFile,
        }}
      />
    </div>
  );
}
