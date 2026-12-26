"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@zhmdff/auth-react";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface AdminHeaderProps {
  title?: string;
  subtitle?: string;
  breadcrumb?: BreadcrumbItem[];
  actions?: React.ReactNode;
}

export default function AdminHeader({
  title = "Portfolio Items",
  subtitle,
  breadcrumb,
  actions,
}: AdminHeaderProps) {
  const { logout } = useAuth();
  const pathname = usePathname();

  const crumbs: BreadcrumbItem[] = breadcrumb ?? [
    { label: "Home", href: "/" },
    { label: "Admin" },
    ...(title ? [{ label: title }] : []),
  ];

  return (
    <header className="border-b border-foreground/10 pb-6 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-widest opacity-40 mb-1">
            {crumbs.map((crumb, index) => (
              <span key={`${crumb.label}-${index}`} className="flex items-center gap-2">
                {index > 0 && <span>/</span>}
                {crumb.href ? (
                  <Link href={crumb.href} className="hover:opacity-100 transition-opacity">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className={index === crumbs.length - 1 ? "opacity-80" : undefined}>
                    {crumb.label}
                  </span>
                )}
              </span>
            ))}
          </div>
          <h1 className="text-2xl font-light tracking-tight truncate">{title}</h1>
          {subtitle && (
            <p className="text-xs font-mono text-muted mt-1 truncate">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center flex-wrap gap-4 text-sm">
          <nav className="flex items-center gap-1 border border-foreground/10 p-1">
            <Link
              href="/admin/portfolio"
              className={`px-3 py-1 text-xs uppercase tracking-widest transition-colors ${
                pathname.startsWith("/admin/portfolio")
                  ? "bg-foreground text-background font-medium"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              Portfolio
            </Link>
            <Link
              href="/admin/messages"
              className={`px-3 py-1 text-xs uppercase tracking-widest transition-colors ${
                pathname.startsWith("/admin/messages")
                  ? "bg-foreground text-background font-medium"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              Messages
            </Link>
          </nav>

          {actions}

          <div className="h-4 w-px bg-foreground/10 hidden sm:block" />

          <button
            onClick={() => logout()}
            className="text-xs uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity cursor-pointer"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
