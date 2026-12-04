"use client";

import { useEffect, useRef, useState } from "react";
import { X, BarChart3 } from "lucide-react";
import { api } from "@/services/api";
import { AnalyticsResponse } from "@/types/chat";

interface AdminDialogProps {
  open: boolean;
  onClose: () => void;
  token: string;
}

export function AdminDialog({ open, onClose, token }: AdminDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setError(null);
      api
        .getAnalytics(token)
        .then(setData)
        .catch((err) => setError(err instanceof Error ? err.message : "Failed to load analytics"));
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, token]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-title"
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={onClose}
      className="m-auto w-full max-w-lg rounded-2xl p-6 shadow-2xl border"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-color)",
        color: "var(--text-primary)",
      }}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-blue-500" />
          <h1 id="admin-title" className="text-lg font-bold">
            Admin Analytics
          </h1>
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label="Close analytics"
          className="p-1.5 rounded-lg hover:opacity-80"
          style={{ backgroundColor: "var(--bg-muted)" }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error && <p className="text-sm text-red-500 mb-3">{error}</p>}

      {!data && !error && (
        <p className="text-sm py-8 text-center" style={{ color: "var(--text-muted)" }}>
          Loading analytics...
        </p>
      )}

      {data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: "Total Users", value: data.totalUsers },
              { label: "Conversations", value: data.totalConversations },
              { label: "Total Messages", value: data.totalMessages },
              { label: "Avg Latency", value: `${data.avgResponseTimeMs} ms` },
              { label: "Thumbs Up", value: data.positiveRatings },
              { label: "Thumbs Down", value: data.negativeRatings },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-3 rounded-xl border"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-color)",
                }}
              >
                <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {stat.label}
                </div>
                <div className="text-xl font-bold mt-1">{stat.value}</div>
              </div>
            ))}
          </div>

          <div
            className="p-4 rounded-xl border"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-color)",
            }}
          >
            <h2 className="text-sm font-semibold mb-2">Conversations by Category</h2>
            <div className="space-y-1.5 text-sm">
              {Object.entries(data.conversationsByCategory).length === 0 ? (
                <p style={{ color: "var(--text-muted)" }}>No conversations yet.</p>
              ) : (
                Object.entries(data.conversationsByCategory).map(([cat, count]) => (
                  <div key={cat} className="flex justify-between">
                    <span>{cat}</span>
                    <span className="font-semibold">{count}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
