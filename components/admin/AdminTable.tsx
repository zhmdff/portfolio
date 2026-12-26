"use client";

import React from "react";

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  align?: "left" | "center" | "right";
  width?: string;
  headerClassName?: string;
  cellClassName?: string;
  cell: (row: T, index: number) => React.ReactNode;
}

export interface DataTableEmptyState {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string | number;
  rowClassName?: (row: T, index: number) => string;
  loading?: boolean;
  loadingRows?: number;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  emptyState?: DataTableEmptyState;
}

const ALIGN_CLASS: Record<"left" | "center" | "right", string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  rowClassName,
  loading = false,
  loadingRows = 5,
  toolbar,
  footer,
  emptyState,
}: DataTableProps<T>) {
  return (
    <div className="border border-border bg-background">
      {toolbar && (
        <div className="px-4 py-3 border-b border-border">{toolbar}</div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-foreground/[0.025] border-b border-border text-[11px] uppercase tracking-[0.14em] text-muted font-medium">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  style={col.width ? { width: col.width } : undefined}
                  className={`px-4 py-3 font-medium whitespace-nowrap ${
                    ALIGN_CLASS[col.align ?? "left"]
                  } ${col.headerClassName ?? ""}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {loading ? (
              Array.from({ length: loadingRows }).map((_, rowIdx) => (
                <tr key={`skeleton-${rowIdx}`} aria-hidden="true">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 align-middle ${
                        ALIGN_CLASS[col.align ?? "left"]
                      }`}
                    >
                      <div
                        className={`h-4 bg-foreground/[0.07] animate-pulse ${
                          col.align === "right"
                            ? "ml-auto w-16"
                            : col.align === "center"
                              ? "mx-auto w-12"
                              : "w-3/4 max-w-[200px]"
                        }`}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-14 text-center">
                  <div className="space-y-2 max-w-sm mx-auto">
                    <p className="text-sm font-medium text-foreground">
                      {emptyState?.title ?? "No records found"}
                    </p>
                    {emptyState?.description && (
                      <p className="text-xs text-muted leading-relaxed">
                        {emptyState.description}
                      </p>
                    )}
                    {emptyState?.action && (
                      <div className="pt-2 flex justify-center">
                        {emptyState.action}
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, index) => (
                <tr
                  key={getRowKey(row)}
                  className={`hover:bg-foreground/[0.02] transition-colors ${
                    rowClassName?.(row, index) ?? ""
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 align-middle ${
                        ALIGN_CLASS[col.align ?? "left"]
                      } ${col.cellClassName ?? ""}`}
                    >
                      {col.cell(row, index)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {footer && (
        <div className="px-4 py-2.5 border-t border-border bg-foreground/[0.015] text-xs text-muted">
          {footer}
        </div>
      )}
    </div>
  );
}

export default DataTable;
