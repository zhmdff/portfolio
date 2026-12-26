"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  DownloadLink,
  PortfolioAdminItem,
  PortfolioKind,
  UpsertPortfolioItemRequest,
  downloadUrl,
  imageUrl,
} from "@/lib/portfolio-api";
import {
  AdminButton,
  AlertBanner,
  FormField,
  FormSection,
  TextArea,
  TextInput,
  ToggleSwitch,
} from "@/components/admin/AdminFormControls";

export interface PortfolioFormMediaProps {
  itemId: number;
  image: string | null;
  fileName: string | null;
  downloadCount: number;
  onUploadImage: (file: File) => Promise<void>;
  onUploadFile: (file: File) => Promise<void>;
}

export interface PortfolioFormProps {
  initialValues?: PortfolioAdminItem;
  onSubmit: (
    values: UpsertPortfolioItemRequest,
    options: { stay: boolean }
  ) => Promise<void>;
  submitLabel: string;
  isNew?: boolean;
  cancelHref?: string;
  media?: PortfolioFormMediaProps;
}

type LangView = "az" | "en" | "both";
type FieldErrors = Record<string, string>;

const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const KIND_OPTIONS: Array<{ value: PortfolioKind; label: string; description: string }> = [
  { value: "Web", label: "Web", description: "Website or web app" },
  { value: "Software", label: "Software", description: "Desktop or CLI tool" },
  { value: "Package", label: "Package", description: "Library, NuGet or npm" },
];

const URL_PLACEHOLDERS: Record<PortfolioKind, string> = {
  Web: "https://example.com",
  Software: "https://example.com/product",
  Package: "https://www.nuget.org/packages/...",
};

function toInitialRequest(v?: PortfolioAdminItem): UpsertPortfolioItemRequest {
  return {
    Slug: v?.Slug ?? "",
    Published: v?.Published ?? false,
    PinnedWeb: v?.PinnedWeb ?? false,
    PinnedSoftware: v?.PinnedSoftware ?? false,
    PinnedPackage: v?.PinnedPackage ?? false,
    Name: v?.Name ?? "",
    NameEn: v?.NameEn ?? "",
    Subtitle: v?.Subtitle ?? null,
    SubtitleEn: v?.SubtitleEn ?? null,
    Description: v?.Description ?? "",
    DescriptionEn: v?.DescriptionEn ?? "",
    TechnicalDetails: v?.TechnicalDetails ? [...v.TechnicalDetails] : [],
    TechnicalDetailsEn: v?.TechnicalDetailsEn ? [...v.TechnicalDetailsEn] : [],
    Tags: v?.Tags ? [...v.Tags] : [],
    Url: v?.Url ?? null,
    GithubUrl: v?.GithubUrl ?? null,
    Version: v?.Version ?? null,
    Platform: v?.Platform ?? null,
    Kind: v?.Kind ?? "Web",
    DownloadLinks: v?.DownloadLinks
      ? v.DownloadLinks.map((d) => ({ Name: d.Name, Url: d.Url }))
      : [],
  };
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function normalizeOptional(value: string | null | undefined): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed : null;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function mergeTags(existing: string[], incomingRaw: string): string[] {
  const parts = incomingRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return existing;

  const seen = new Set(existing.map((t) => t.toLowerCase()));
  const next = [...existing];
  for (const part of parts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      next.push(part);
    }
  }
  return next;
}

function normalizePayload(
  values: UpsertPortfolioItemRequest,
  detailsAz: string[],
  detailsEn: string[],
  tags: string[],
  downloadLinks: DownloadLink[]
): UpsertPortfolioItemRequest {
  const cleanedLinks = downloadLinks
    .map((l) => ({ Name: l.Name.trim(), Url: l.Url.trim() }))
    .filter((l) => l.Name || l.Url);

  return {
    Slug: values.Slug.trim(),
    Published: values.Published,
    PinnedWeb: values.Kind === "Web" ? values.PinnedWeb : false,
    PinnedSoftware: values.Kind === "Software" ? values.PinnedSoftware : false,
    PinnedPackage: values.Kind === "Package" ? values.PinnedPackage : false,
    Kind: values.Kind,
    Name: values.Name.trim(),
    NameEn: values.NameEn.trim(),
    Subtitle: normalizeOptional(values.Subtitle),
    SubtitleEn: normalizeOptional(values.SubtitleEn),
    Description: values.Description.trim(),
    DescriptionEn: values.DescriptionEn.trim(),
    TechnicalDetails: detailsAz.map((d) => d.trim()).filter(Boolean),
    TechnicalDetailsEn: detailsEn.map((d) => d.trim()).filter(Boolean),
    Tags: tags.map((t) => t.trim()).filter(Boolean),
    Url: normalizeOptional(values.Url),
    GithubUrl: normalizeOptional(values.GithubUrl),
    Version: normalizeOptional(values.Version),
    Platform: normalizeOptional(values.Platform),
    DownloadLinks: cleanedLinks,
  };
}

function validatePayload(payload: UpsertPortfolioItemRequest): FieldErrors {
  const errors: FieldErrors = {};

  if (!payload.Slug) {
    errors.Slug = "Slug is required.";
  } else if (payload.Slug.length > 200) {
    errors.Slug = "Slug must be 200 characters or fewer.";
  } else if (!SLUG_REGEX.test(payload.Slug)) {
    errors.Slug = "Use lowercase letters, numbers, and single hyphens (e.g. my-project).";
  }

  if (!payload.Name) {
    errors.Name = "AZ name is required.";
  } else if (payload.Name.length > 200) {
    errors.Name = "AZ name must be 200 characters or fewer.";
  }

  if (!payload.NameEn) {
    errors.NameEn = "EN name is required.";
  } else if (payload.NameEn.length > 200) {
    errors.NameEn = "EN name must be 200 characters or fewer.";
  }

  if (payload.Subtitle && payload.Subtitle.length > 200) {
    errors.Subtitle = "AZ subtitle must be 200 characters or fewer.";
  }
  if (payload.SubtitleEn && payload.SubtitleEn.length > 200) {
    errors.SubtitleEn = "EN subtitle must be 200 characters or fewer.";
  }

  if (!payload.Description) {
    errors.Description = "AZ description is required.";
  } else if (payload.Description.length > 2000) {
    errors.Description = "AZ description must be 2000 characters or fewer.";
  }

  if (!payload.DescriptionEn) {
    errors.DescriptionEn = "EN description is required.";
  } else if (payload.DescriptionEn.length > 2000) {
    errors.DescriptionEn = "EN description must be 2000 characters or fewer.";
  }

  if (payload.Url) {
    if (payload.Url.length > 500) {
      errors.Url = "URL must be 500 characters or fewer.";
    } else if (!isValidHttpUrl(payload.Url)) {
      errors.Url = "Enter a valid http:// or https:// URL.";
    }
  }

  if (payload.GithubUrl) {
    if (payload.GithubUrl.length > 500) {
      errors.GithubUrl = "GitHub URL must be 500 characters or fewer.";
    } else if (!isValidHttpUrl(payload.GithubUrl)) {
      errors.GithubUrl = "Enter a valid http:// or https:// URL.";
    }
  }

  if (payload.Version && payload.Version.length > 50) {
    errors.Version = "Version must be 50 characters or fewer.";
  }
  if (payload.Platform && payload.Platform.length > 100) {
    errors.Platform = "Platform must be 100 characters or fewer.";
  }

  payload.DownloadLinks.forEach((link, idx) => {
    if (!link.Name) {
      errors[`DownloadLinks.${idx}.Name`] = "Label is required.";
    } else if (link.Name.length > 100) {
      errors[`DownloadLinks.${idx}.Name`] = "Label must be 100 characters or fewer.";
    }
    if (!link.Url) {
      errors[`DownloadLinks.${idx}.Url`] = "URL is required.";
    } else if (link.Url.length > 500) {
      errors[`DownloadLinks.${idx}.Url`] = "URL must be 500 characters or fewer.";
    } else if (!isValidHttpUrl(link.Url)) {
      errors[`DownloadLinks.${idx}.Url`] = "Enter a valid http:// or https:// URL.";
    }
  });

  return errors;
}

function getPinnedForKind(values: UpsertPortfolioItemRequest, kind: PortfolioKind): boolean {
  if (kind === "Software") return values.PinnedSoftware;
  if (kind === "Package") return values.PinnedPackage;
  return values.PinnedWeb;
}

function withPinnedForKind(
  values: UpsertPortfolioItemRequest,
  kind: PortfolioKind,
  pinned: boolean
): UpsertPortfolioItemRequest {
  return {
    ...values,
    Kind: kind,
    PinnedWeb: kind === "Web" ? pinned : false,
    PinnedSoftware: kind === "Software" ? pinned : false,
    PinnedPackage: kind === "Package" ? pinned : false,
  };
}

function snapshotOf(payload: UpsertPortfolioItemRequest): string {
  return JSON.stringify(payload);
}

/* -------------------------------------------------------------------------- */
/* TechnicalDetailsList                                                       */
/* -------------------------------------------------------------------------- */

interface TechnicalDetailsListProps {
  idPrefix: string;
  label: string;
  items: string[];
  placeholder: string;
  onChange: (items: string[]) => void;
}

function TechnicalDetailsList({
  idPrefix,
  label,
  items,
  placeholder,
  onChange,
}: TechnicalDetailsListProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const focusRow = (index: number) => {
    requestAnimationFrame(() => {
      inputRefs.current[index]?.focus();
    });
  };

  const addRow = (afterIndex?: number) => {
    const insertAt = afterIndex !== undefined ? afterIndex + 1 : items.length;
    const next = [...items];
    next.splice(insertAt, 0, "");
    onChange(next);
    focusRow(insertAt);
  };

  const updateRow = (index: number, value: string) => {
    const next = [...items];
    next[index] = value;
    onChange(next);
  };

  const removeRow = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const handlePaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    if (!text.includes("\n") && !text.includes("\r")) return;
    e.preventDefault();
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const next = [...items];
    next.splice(index, 1, ...lines);
    onChange(next);
    focusRow(index + lines.length - 1);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium tracking-wide text-foreground">{label}</span>
        <span className="text-[11px] font-mono text-muted">
          {items.filter((i) => i.trim()).length} items
        </span>
      </div>

      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-6 text-right text-[11px] font-mono text-muted shrink-0 select-none">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <TextInput
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                id={`${idPrefix}-${idx}`}
                value={item}
                onChange={(e) => updateRow(idx, e.target.value)}
                onPaste={(e) => handlePaste(idx, e)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addRow(idx);
                  }
                }}
                placeholder={placeholder}
                aria-label={`${label} item ${idx + 1}`}
              />
              <button
                type="button"
                onClick={() => removeRow(idx)}
                className="shrink-0 w-8 h-9 inline-flex items-center justify-center border border-transparent text-muted hover:text-error hover:border-error/40 transition-colors cursor-pointer"
                title="Remove detail"
                aria-label={`Remove ${label} item ${idx + 1}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-1">
        <AdminButton size="sm" variant="secondary" onClick={() => addRow()}>
          + Add detail
        </AdminButton>
        <span className="text-[11px] text-muted">
          Paste multiple lines to split automatically.
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* PortfolioForm                                                              */
/* -------------------------------------------------------------------------- */

export default function PortfolioForm({
  initialValues,
  onSubmit,
  submitLabel,
  isNew = false,
  cancelHref = "/admin/portfolio",
  media,
}: PortfolioFormProps) {
  const initialRequest = useMemo(
    () => toInitialRequest(initialValues),
    // Initialize baseline once on mount so parent re-renders (e.g. media upload)
    // do not reset unsaved form inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [values, setValues] = useState<UpsertPortfolioItemRequest>(initialRequest);
  const [detailsAz, setDetailsAz] = useState<string[]>(initialRequest.TechnicalDetails);
  const [detailsEn, setDetailsEn] = useState<string[]>(initialRequest.TechnicalDetailsEn);
  const [tags, setTags] = useState<string[]>(initialRequest.Tags);
  const [tagInput, setTagInput] = useState("");
  const [downloadLinks, setDownloadLinks] = useState<DownloadLink[]>(
    initialRequest.DownloadLinks
  );

  const [slugManuallyEdited, setSlugManuallyEdited] = useState(!isNew);
  const [langView, setLangView] = useState<LangView>("az");
  const [releaseExpanded, setReleaseExpanded] = useState<boolean>(
    initialRequest.Kind !== "Web" ||
      Boolean(initialRequest.Version?.trim()) ||
      Boolean(initialRequest.Platform?.trim()) ||
      initialRequest.DownloadLinks.length > 0 ||
      Boolean(media?.fileName)
  );

  const [baselineSlug, setBaselineSlug] = useState(initialRequest.Slug);
  const [baselineSnapshot, setBaselineSnapshot] = useState(() =>
    snapshotOf(
      normalizePayload(
        initialRequest,
        initialRequest.TechnicalDetails,
        initialRequest.TechnicalDetailsEn,
        initialRequest.Tags,
        initialRequest.DownloadLinks
      )
    )
  );

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savingMode, setSavingMode] = useState<"leave" | "stay" | null>(null);

  const [imageVersion, setImageVersion] = useState(0);
  const [uploadingKind, setUploadingKind] = useState<"image" | "file" | null>(null);
  const [imageMessage, setImageMessage] = useState<{ type: "error" | "info"; text: string } | null>(null);
  const [fileMessage, setFileMessage] = useState<{ type: "error" | "info"; text: string } | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentTagsWithPending = useMemo(
    () => (tagInput.trim() ? mergeTags(tags, tagInput) : tags),
    [tags, tagInput]
  );

  const currentSnapshot = useMemo(
    () =>
      snapshotOf(
        normalizePayload(values, detailsAz, detailsEn, currentTagsWithPending, downloadLinks)
      ),
    [values, detailsAz, detailsEn, currentTagsWithPending, downloadLinks]
  );

  const isDirty = currentSnapshot !== baselineSnapshot;
  const slugChangedOnEdit = !isNew && values.Slug.trim() !== baselineSlug;

  const azHasMissing = !values.Name.trim() || !values.Description.trim();
  const enHasMissing = !values.NameEn.trim() || !values.DescriptionEn.trim();
  const azHasError = Boolean(
    fieldErrors.Name || fieldErrors.Subtitle || fieldErrors.Description
  );
  const enHasError = Boolean(
    fieldErrors.NameEn || fieldErrors.SubtitleEn || fieldErrors.DescriptionEn
  );

  const clearError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const setField = <K extends keyof UpsertPortfolioItemRequest>(
    key: K,
    val: UpsertPortfolioItemRequest[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    clearError(key);
  };

  const handleKindChange = (nextKind: PortfolioKind) => {
    setValues((prev) => {
      const wasPinned = getPinnedForKind(prev, prev.Kind);
      return withPinnedForKind(prev, nextKind, wasPinned);
    });
    if (nextKind !== "Web") {
      setReleaseExpanded(true);
    }
  };

  const handleNameAzChange = (name: string) => {
    clearError("Name");
    if (isNew && !slugManuallyEdited) {
      clearError("Slug");
      setValues((prev) => ({ ...prev, Name: name, Slug: slugify(name) }));
    } else {
      setValues((prev) => ({ ...prev, Name: name }));
    }
  };

  const handleSlugChange = (slug: string) => {
    setSlugManuallyEdited(true);
    setField("Slug", slug);
  };

  const handleResetSlugSync = () => {
    setSlugManuallyEdited(false);
    setField("Slug", slugify(values.Name));
  };

  const commitTagInput = () => {
    if (!tagInput.trim()) return;
    setTags((prev) => mergeTags(prev, tagInput));
    setTagInput("");
  };

  const removeTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const addDownloadLink = () => {
    setDownloadLinks((prev) => [...prev, { Name: "", Url: "" }]);
  };

  const updateDownloadLink = (idx: number, key: keyof DownloadLink, value: string) => {
    setDownloadLinks((prev) =>
      prev.map((link, i) => (i === idx ? { ...link, [key]: value } : link))
    );
    clearError(`DownloadLinks.${idx}.${key}`);
  };

  const removeDownloadLink = (idx: number) => {
    setDownloadLinks((prev) => prev.filter((_, i) => i !== idx));
    setFieldErrors((prev) => {
      const next: FieldErrors = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!k.startsWith("DownloadLinks.")) {
          next[k] = v;
        }
      }
      return next;
    });
  };

  const executeSubmit = async (stay: boolean) => {
    setSubmitError(null);

    const flushedTags = tagInput.trim() ? mergeTags(tags, tagInput) : tags;
    if (flushedTags !== tags) {
      setTags(flushedTags);
      setTagInput("");
    }

    const cleanedDownloadLinks = downloadLinks.filter(
      (l) => l.Name.trim() || l.Url.trim()
    );
    const payload = normalizePayload(
      values,
      detailsAz,
      detailsEn,
      flushedTags,
      cleanedDownloadLinks
    );

    const errors = validatePayload(payload);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);

      // Reveal release section if any release field failed validation.
      if (
        errors.Version ||
        errors.Platform ||
        Object.keys(errors).some((k) => k.startsWith("DownloadLinks."))
      ) {
        setReleaseExpanded(true);
      }

      // Switch language tab if errors are hidden inside the inactive tab.
      const hasAzErr = Boolean(errors.Name || errors.Subtitle || errors.Description);
      const hasEnErr = Boolean(errors.NameEn || errors.SubtitleEn || errors.DescriptionEn);
      if (langView === "az" && !hasAzErr && hasEnErr) {
        setLangView("en");
      } else if (langView === "en" && !hasEnErr && hasAzErr) {
        setLangView("az");
      }

      setSubmitError("Please fix the highlighted fields before saving.");
      return;
    }

    setFieldErrors({});
    setSavingMode(stay ? "stay" : "leave");
    try {
      await onSubmit(payload, { stay });
      if (stay) {
        setValues(payload);
        setDetailsAz(payload.TechnicalDetails);
        setDetailsEn(payload.TechnicalDetailsEn);
        setTags(payload.Tags);
        setDownloadLinks(payload.DownloadLinks);
        setBaselineSlug(payload.Slug);
        setBaselineSnapshot(snapshotOf(payload));
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to save changes.");
    } finally {
      setSavingMode(null);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeSubmit(false);
  };

  const handleImageFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !media) return;

    setImageMessage(null);
    setUploadingKind("image");
    try {
      await media.onUploadImage(file);
      setImageVersion((v) => v + 1);
      setImageMessage({ type: "info", text: "Cover image updated." });
    } catch (err) {
      setImageMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to upload cover image.",
      });
    } finally {
      setUploadingKind(null);
    }
  };

  const handleDownloadFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !media) return;

    setFileMessage(null);
    setUploadingKind("file");
    try {
      await media.onUploadFile(file);
      setFileMessage({ type: "info", text: "Downloadable file updated." });
    } catch (err) {
      setFileMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to upload file.",
      });
    } finally {
      setUploadingKind(null);
    }
  };

  const handleCancelClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isDirty && !window.confirm("Discard unsaved changes?")) {
      e.preventDefault();
    }
  };

  const renderAzFields = () => (
    <div className="space-y-4">
      {langView === "both" && (
        <p className="text-[11px] font-mono uppercase tracking-widest text-muted border-b border-border pb-1.5">
          Azerbaijani (AZ)
        </p>
      )}
      <FormField
        id="field-name-az"
        label="Name (AZ)"
        required
        meta={`${values.Name.length}/200`}
        error={fieldErrors.Name}
      >
        <TextInput
          id="field-name-az"
          value={values.Name}
          onChange={(e) => handleNameAzChange(e.target.value)}
          placeholder="e.g. Layihə Adı"
          maxLength={200}
          invalid={Boolean(fieldErrors.Name)}
        />
      </FormField>

      <FormField
        id="field-subtitle-az"
        label="Subtitle (AZ)"
        meta={`${(values.Subtitle ?? "").length}/200`}
        error={fieldErrors.Subtitle}
      >
        <TextInput
          id="field-subtitle-az"
          value={values.Subtitle ?? ""}
          onChange={(e) => setField("Subtitle", e.target.value)}
          placeholder="Short one-line subtitle"
          maxLength={200}
          invalid={Boolean(fieldErrors.Subtitle)}
        />
      </FormField>

      <FormField
        id="field-description-az"
        label="Description (AZ)"
        required
        meta={`${values.Description.length}/2000`}
        error={fieldErrors.Description}
      >
        <TextArea
          id="field-description-az"
          value={values.Description}
          onChange={(e) => setField("Description", e.target.value)}
          rows={4}
          placeholder="Describe what the project does and the problem it solves"
          maxLength={2000}
          invalid={Boolean(fieldErrors.Description)}
        />
      </FormField>

      <TechnicalDetailsList
        idPrefix="detail-az"
        label="Technical Details (AZ)"
        items={detailsAz}
        placeholder="e.g. Built with .NET 8 and PostgreSQL"
        onChange={setDetailsAz}
      />
    </div>
  );

  const renderEnFields = () => (
    <div className="space-y-4">
      {langView === "both" && (
        <p className="text-[11px] font-mono uppercase tracking-widest text-muted border-b border-border pb-1.5">
          English (EN)
        </p>
      )}
      <FormField
        id="field-name-en"
        label="Name (EN)"
        required
        meta={`${values.NameEn.length}/200`}
        error={fieldErrors.NameEn}
      >
        <TextInput
          id="field-name-en"
          value={values.NameEn}
          onChange={(e) => setField("NameEn", e.target.value)}
          placeholder="e.g. Project Name"
          maxLength={200}
          invalid={Boolean(fieldErrors.NameEn)}
        />
      </FormField>

      <FormField
        id="field-subtitle-en"
        label="Subtitle (EN)"
        meta={`${(values.SubtitleEn ?? "").length}/200`}
        error={fieldErrors.SubtitleEn}
      >
        <TextInput
          id="field-subtitle-en"
          value={values.SubtitleEn ?? ""}
          onChange={(e) => setField("SubtitleEn", e.target.value)}
          placeholder="Short one-line subtitle"
          maxLength={200}
          invalid={Boolean(fieldErrors.SubtitleEn)}
        />
      </FormField>

      <FormField
        id="field-description-en"
        label="Description (EN)"
        required
        meta={`${values.DescriptionEn.length}/2000`}
        error={fieldErrors.DescriptionEn}
      >
        <TextArea
          id="field-description-en"
          value={values.DescriptionEn}
          onChange={(e) => setField("DescriptionEn", e.target.value)}
          rows={4}
          placeholder="Describe what the project does and the problem it solves"
          maxLength={2000}
          invalid={Boolean(fieldErrors.DescriptionEn)}
        />
      </FormField>

      <TechnicalDetailsList
        idPrefix="detail-en"
        label="Technical Details (EN)"
        items={detailsEn}
        placeholder="e.g. Built with .NET 8 and PostgreSQL"
        onChange={setDetailsEn}
      />
    </div>
  );

  const isPinned = getPinnedForKind(values, values.Kind);
  const coverSrc = media?.image ? `${imageUrl(media.image)}?v=${imageVersion}` : null;
  const isSaving = savingMode !== null;

  return (
    <form noValidate onSubmit={handleFormSubmit} className="space-y-6">
      {submitError && (
        <AlertBanner variant="error" title="Cannot save">
          {submitError}
        </AlertBanner>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-start">
        {/* ── Left Column: Form Content ───────────────────────────────────── */}
        <div className="space-y-6 min-w-0">
          {/* Basics */}
          <FormSection
            title="Basics"
            description="Choose what kind of project this is and its public URL slug."
          >
            <FormField label="Project Kind" required>
              <div
                role="radiogroup"
                aria-label="Project Kind"
                className="grid grid-cols-1 sm:grid-cols-3 gap-2"
              >
                {KIND_OPTIONS.map((option) => {
                  const selected = values.Kind === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleKindChange(option.value)}
                      className={`text-left border px-4 py-3 transition-colors cursor-pointer ${
                        selected
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-transparent text-foreground hover:border-foreground/50"
                      }`}
                    >
                      <span className="block text-xs uppercase tracking-[0.16em] font-medium">
                        {option.label}
                      </span>
                      <span
                        className={`block text-[11px] mt-1 ${
                          selected ? "text-background/75" : "text-muted"
                        }`}
                      >
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </FormField>

            <FormField
              id="field-slug"
              label="URL Slug"
              required
              meta={
                isNew && slugManuallyEdited ? (
                  <button
                    type="button"
                    onClick={handleResetSlugSync}
                    className="underline hover:text-foreground transition-colors cursor-pointer"
                  >
                    Auto-sync
                  </button>
                ) : (
                  `${values.Slug.length}/200`
                )
              }
              hint={
                isNew && !slugManuallyEdited
                  ? "Auto-generated from AZ name. Lowercase letters, numbers, and hyphens only."
                  : "Lowercase letters, numbers, and single hyphens only (e.g. my-project)."
              }
              error={fieldErrors.Slug}
            >
              <TextInput
                id="field-slug"
                prefix="/projects/"
                value={values.Slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="my-project-slug"
                maxLength={200}
                invalid={Boolean(fieldErrors.Slug)}
                className="font-mono"
              />
            </FormField>

            {slugChangedOnEdit && (
              <AlertBanner variant="warning">
                Changing the slug from{" "}
                <span className="font-mono">/{baselineSlug}</span> to{" "}
                <span className="font-mono">/{values.Slug.trim() || "..."}</span> will
                break existing links and bookmarks.
              </AlertBanner>
            )}
          </FormSection>

          {/* Content (AZ & EN) */}
          <FormSection
            title="Content"
            description="Both Azerbaijani and English names and descriptions are required."
            headerRight={
              <div
                role="tablist"
                aria-label="Content language view"
                className="inline-flex border border-border p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={langView === "az"}
                  onClick={() => setLangView("az")}
                  className={`px-3 py-1 text-[11px] uppercase tracking-widest transition-colors cursor-pointer flex items-center gap-1.5 ${
                    langView === "az"
                      ? "bg-foreground text-background font-medium"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  <span>AZ</span>
                  {(azHasError || azHasMissing) && (
                    <span
                      title="Missing or invalid required AZ fields"
                      className={`inline-block w-1.5 h-1.5 rounded-full ${
                        langView === "az" ? "bg-background" : "bg-error"
                      }`}
                    />
                  )}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={langView === "en"}
                  onClick={() => setLangView("en")}
                  className={`px-3 py-1 text-[11px] uppercase tracking-widest transition-colors cursor-pointer flex items-center gap-1.5 ${
                    langView === "en"
                      ? "bg-foreground text-background font-medium"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  <span>EN</span>
                  {(enHasError || enHasMissing) && (
                    <span
                      title="Missing or invalid required EN fields"
                      className={`inline-block w-1.5 h-1.5 rounded-full ${
                        langView === "en" ? "bg-background" : "bg-error"
                      }`}
                    />
                  )}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={langView === "both"}
                  onClick={() => setLangView("both")}
                  className={`hidden md:inline-flex px-3 py-1 text-[11px] uppercase tracking-widest transition-colors cursor-pointer ${
                    langView === "both"
                      ? "bg-foreground text-background font-medium"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  Side by Side
                </button>
              </div>
            }
          >
            {langView === "az" && renderAzFields()}
            {langView === "en" && renderEnFields()}
            {langView === "both" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {renderAzFields()}
                {renderEnFields()}
              </div>
            )}
          </FormSection>

          {/* Links & Tags */}
          <FormSection
            title="Links & Tags"
            description="Categorize the project and link to its live site or source code."
          >
            <FormField
              id="field-tag-input"
              label="Tags"
              meta={`${tags.length} added`}
              hint="Press Enter or comma to add a tag. Paste comma-separated values to add multiple."
            >
              <div className="space-y-2.5">
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 border border-border px-2.5 py-1 text-[11px] uppercase tracking-widest text-foreground bg-foreground/[0.03]"
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="text-muted hover:text-error leading-none cursor-pointer"
                          aria-label={`Remove tag ${tag}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <TextInput
                    id="field-tag-input"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        commitTagInput();
                      } else if (
                        e.key === "Backspace" &&
                        !tagInput &&
                        tags.length > 0
                      ) {
                        setTags((prev) => prev.slice(0, -1));
                      }
                    }}
                    onPaste={(e) => {
                      const text = e.clipboardData.getData("text");
                      if (!text.includes(",")) return;
                      e.preventDefault();
                      setTags((prev) => mergeTags(prev, text));
                      setTagInput("");
                    }}
                    placeholder="e.g. NEXT.JS, TS, DOTNET"
                  />
                  <AdminButton
                    variant="secondary"
                    onClick={commitTagInput}
                    disabled={!tagInput.trim()}
                    className="shrink-0"
                  >
                    Add
                  </AdminButton>
                </div>
              </div>
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                id="field-url"
                label="Live / Project URL"
                meta={
                  values.Url && isValidHttpUrl(values.Url.trim()) ? (
                    <a
                      href={values.Url.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-foreground transition-colors"
                    >
                      Open ↗
                    </a>
                  ) : undefined
                }
                error={fieldErrors.Url}
              >
                <TextInput
                  id="field-url"
                  type="url"
                  value={values.Url ?? ""}
                  onChange={(e) => setField("Url", e.target.value)}
                  placeholder={URL_PLACEHOLDERS[values.Kind]}
                  maxLength={500}
                  invalid={Boolean(fieldErrors.Url)}
                />
              </FormField>

              <FormField
                id="field-github-url"
                label="GitHub URL"
                meta={
                  values.GithubUrl && isValidHttpUrl(values.GithubUrl.trim()) ? (
                    <a
                      href={values.GithubUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-foreground transition-colors"
                    >
                      Open ↗
                    </a>
                  ) : undefined
                }
                error={fieldErrors.GithubUrl}
              >
                <TextInput
                  id="field-github-url"
                  type="url"
                  value={values.GithubUrl ?? ""}
                  onChange={(e) => setField("GithubUrl", e.target.value)}
                  placeholder="https://github.com/user/repo"
                  maxLength={500}
                  invalid={Boolean(fieldErrors.GithubUrl)}
                />
              </FormField>
            </div>
          </FormSection>

          {/* Release & Downloads */}
          {!releaseExpanded && values.Kind === "Web" ? (
            <div className="border border-border bg-background px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xs uppercase tracking-[0.18em] font-medium text-foreground">
                  Release & Downloads
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Optional for Web projects (version, platform, download links, or file upload).
                </p>
              </div>
              <AdminButton
                size="sm"
                variant="secondary"
                onClick={() => setReleaseExpanded(true)}
              >
                Expand
              </AdminButton>
            </div>
          ) : (
            <FormSection
              title="Release & Downloads"
              description="Version info, external download links, and hosted binary uploads."
              headerRight={
                values.Kind === "Web" ? (
                  <AdminButton
                    size="sm"
                    variant="ghost"
                    onClick={() => setReleaseExpanded(false)}
                  >
                    Collapse
                  </AdminButton>
                ) : undefined
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  id="field-version"
                  label="Version"
                  meta={`${(values.Version ?? "").length}/50`}
                  error={fieldErrors.Version}
                >
                  <TextInput
                    id="field-version"
                    value={values.Version ?? ""}
                    onChange={(e) => setField("Version", e.target.value)}
                    placeholder="e.g. 1.0.0"
                    maxLength={50}
                    invalid={Boolean(fieldErrors.Version)}
                  />
                </FormField>

                <FormField
                  id="field-platform"
                  label="Platform"
                  meta={`${(values.Platform ?? "").length}/100`}
                  error={fieldErrors.Platform}
                >
                  <TextInput
                    id="field-platform"
                    value={values.Platform ?? ""}
                    onChange={(e) => setField("Platform", e.target.value)}
                    placeholder="e.g. Windows / .NET 8"
                    maxLength={100}
                    invalid={Boolean(fieldErrors.Platform)}
                  />
                </FormField>
              </div>

              {/* Download Links */}
              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium tracking-wide text-foreground">
                      Download Links (URLs)
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      Add named options such as GitHub Release, MSI Installer, or NuGet.
                    </p>
                  </div>
                  <AdminButton size="sm" variant="secondary" onClick={addDownloadLink}>
                    + Add download link
                  </AdminButton>
                </div>

                {downloadLinks.length > 0 && (
                  <div className="space-y-3">
                    {downloadLinks.map((link, idx) => {
                      const nameErr = fieldErrors[`DownloadLinks.${idx}.Name`];
                      const urlErr = fieldErrors[`DownloadLinks.${idx}.Url`];
                      return (
                        <div
                          key={idx}
                          className="grid grid-cols-1 sm:grid-cols-[180px_minmax(0,1fr)_auto] gap-2 items-start"
                        >
                          <div className="space-y-1">
                            <TextInput
                              value={link.Name}
                              onChange={(e) =>
                                updateDownloadLink(idx, "Name", e.target.value)
                              }
                              placeholder="Label (e.g. Installer)"
                              aria-label={`Download link ${idx + 1} label`}
                              maxLength={100}
                              invalid={Boolean(nameErr)}
                            />
                            {nameErr && <p className="text-xs text-error">{nameErr}</p>}
                          </div>

                          <div className="space-y-1">
                            <TextInput
                              type="url"
                              value={link.Url}
                              onChange={(e) =>
                                updateDownloadLink(idx, "Url", e.target.value)
                              }
                              placeholder="https://github.com/user/repo/releases/..."
                              aria-label={`Download link ${idx + 1} URL`}
                              maxLength={500}
                              invalid={Boolean(urlErr)}
                            />
                            {urlErr && <p className="text-xs text-error">{urlErr}</p>}
                          </div>

                          <button
                            type="button"
                            onClick={() => removeDownloadLink(idx)}
                            className="w-8 h-9 inline-flex items-center justify-center border border-transparent text-muted hover:text-error hover:border-error/40 transition-colors cursor-pointer"
                            title="Remove download link"
                            aria-label={`Remove download link ${idx + 1}`}
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Hosted Downloadable File */}
              {media && (
                <div className="border border-border bg-foreground/[0.02] p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-medium tracking-wide text-foreground">
                        Hosted Downloadable File
                      </p>
                      {media.fileName ? (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <span className="font-mono text-foreground truncate max-w-[300px]">
                            {media.fileName}
                          </span>
                          <span className="font-mono text-muted">
                            {media.downloadCount} download
                            {media.downloadCount === 1 ? "" : "s"}
                          </span>
                          <a
                            href={downloadUrl(media.itemId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline text-muted hover:text-foreground transition-colors"
                          >
                            Download ↗
                          </a>
                        </div>
                      ) : (
                        <p className="text-xs text-muted">No file uploaded.</p>
                      )}
                    </div>

                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        onChange={handleDownloadFileSelected}
                        className="sr-only"
                      />
                      <AdminButton
                        size="sm"
                        variant="secondary"
                        disabled={uploadingKind !== null}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {uploadingKind === "file"
                          ? "Uploading..."
                          : media.fileName
                            ? "Replace File"
                            : "Upload File"}
                      </AdminButton>
                    </div>
                  </div>

                  {fileMessage && (
                    <AlertBanner variant={fileMessage.type}>
                      {fileMessage.text}
                    </AlertBanner>
                  )}
                </div>
              )}
            </FormSection>
          )}
        </div>

        {/* ── Right Column: Publishing, Cover Image, Actions ─────────────── */}
        <aside className="space-y-6 lg:sticky lg:top-8">
          <FormSection title="Publishing">
            <ToggleSwitch
              checked={values.Published}
              onChange={(checked) => setField("Published", checked)}
              title="Published"
              description={
                values.Published
                  ? "Visible on public site."
                  : "Hidden draft — only visible in admin."
              }
            />

            <div className="border-t border-border pt-5">
              <ToggleSwitch
                checked={isPinned}
                onChange={(checked) =>
                  setValues((prev) => withPinnedForKind(prev, prev.Kind, checked))
                }
                title={`Pin to ${values.Kind} Showcase`}
                description="Homepage displays up to 3 pinned items per kind."
              />
            </div>
          </FormSection>

          <FormSection title="Cover Image">
            {media ? (
              <div className="space-y-3">
                <div className="relative aspect-video w-full border border-border bg-foreground/[0.03] overflow-hidden flex items-center justify-center">
                  {coverSrc ? (
                    <Image
                      src={coverSrc}
                      alt={values.NameEn || values.Name || "Cover preview"}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <span className="text-xs uppercase tracking-widest text-muted">
                      No cover image
                    </span>
                  )}
                </div>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileSelected}
                  className="sr-only"
                />

                <AdminButton
                  size="sm"
                  variant="secondary"
                  disabled={uploadingKind !== null}
                  onClick={() => imageInputRef.current?.click()}
                  className="w-full"
                >
                  {uploadingKind === "image"
                    ? "Uploading..."
                    : media.image
                      ? "Replace Image"
                      : "Upload Image"}
                </AdminButton>

                {imageMessage && (
                  <AlertBanner variant={imageMessage.type}>
                    {imageMessage.text}
                  </AlertBanner>
                )}

                <p className="text-[11px] text-muted">
                  Uploads save immediately without affecting unsaved form edits.
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted leading-relaxed">
                Cover image and downloadable file can be uploaded right after creating
                this item.
              </p>
            )}
          </FormSection>

          {/* Actions Card */}
          <div className="border border-border bg-background p-5 space-y-3">
            <div className="flex items-center justify-between text-xs pb-2 border-b border-border">
              <span className="uppercase tracking-widest text-muted">Status</span>
              <span
                className={`font-mono ${
                  isDirty ? "text-warning font-medium" : "text-muted"
                }`}
              >
                {isDirty ? "Unsaved changes" : "No unsaved changes"}
              </span>
            </div>

            <AdminButton
              type="submit"
              variant="primary"
              disabled={isSaving}
              className="w-full"
            >
              {savingMode === "leave" ? "Saving..." : submitLabel}
            </AdminButton>

            {!isNew && (
              <AdminButton
                type="button"
                variant="secondary"
                disabled={isSaving}
                onClick={() => void executeSubmit(true)}
                className="w-full"
              >
                {savingMode === "stay" ? "Saving..." : "Save & Keep Editing"}
              </AdminButton>
            )}

            <Link
              href={cancelHref}
              onClick={handleCancelClick}
              className="block text-center text-xs uppercase tracking-[0.16em] text-muted hover:text-foreground transition-colors py-1.5"
            >
              Cancel
            </Link>
          </div>
        </aside>
      </div>
    </form>
  );
}
