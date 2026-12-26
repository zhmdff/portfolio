"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@zhmdff/auth-react";
import AdminHeader from "@/components/admin/AdminHeader";
import PortfolioForm from "@/components/admin/PortfolioForm";
import { createPortfolioItem, UpsertPortfolioItemRequest } from "@/lib/portfolio-api";

export default function NewPortfolioItemPage() {
  const router = useRouter();
  const { fetch: authFetch } = useAuth();

  const handleSubmit = async (values: UpsertPortfolioItemRequest) => {
    const created = await createPortfolioItem(authFetch, values);
    router.push(`/admin/portfolio/${created.Id}/edit`);
  };

  return (
    <div className="max-w-5xl mx-auto p-6 sm:p-8 space-y-6">
      <AdminHeader
        title="New Portfolio Item"
        breadcrumb={[
          { label: "Home", href: "/" },
          { label: "Admin" },
          { label: "Portfolio", href: "/admin/portfolio" },
          { label: "New" },
        ]}
        actions={
          <Link
            href="/admin/portfolio"
            className="inline-flex items-center justify-center border border-border px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-foreground hover:border-foreground hover:bg-foreground hover:text-background transition-colors"
          >
            ← Back
          </Link>
        }
      />

      <PortfolioForm
        onSubmit={handleSubmit}
        submitLabel="Create Item"
        isNew
        cancelHref="/admin/portfolio"
      />
    </div>
  );
}
