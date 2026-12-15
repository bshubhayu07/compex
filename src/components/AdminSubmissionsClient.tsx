"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Edit3,
  ExternalLink,
  Lock,
  LogOut,
  ShieldAlert,
  X,
} from "lucide-react";
import { formatInrFull, formatVerifiedDate } from "@/lib/format";
import {
  FUEL_TYPES,
  SEGMENTS,
  TRANSMISSIONS,
  type FuelType,
  type Segment,
  type TransmissionType,
} from "@/lib/types";
import type { CarSubmissionPayload, DuplicateCheckResult } from "@/lib/submission-validation";

interface AdminSubmissionItem {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  sourceUrl: string;
  submitterEmail: string | null;
  reviewNotes: string | null;
  createdAt: string;
  reviewedAt: string | null;
  payload: CarSubmissionPayload | null;
  warnings: string[];
  duplicates: DuplicateCheckResult;
}

interface AdminSubmissionsClientProps {
  isAuthConfigured: boolean;
  initialAuthenticated: boolean;
  initialUsername: string | null;
}

export function AdminSubmissionsClient({
  isAuthConfigured,
  initialAuthenticated,
  initialUsername,
}: AdminSubmissionsClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [usernameDisplay, setUsernameDisplay] = useState<string | null>(initialUsername);

  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [statusTab, setStatusTab] = useState<"PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [items, setItems] = useState<AdminSubmissionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<CarSubmissionPayload | null>(null);
  const [reviewNotesById, setReviewNotesById] = useState<Record<string, string>>({});

  const fetchSubmissions = useCallback(async () => {
    try {
      const response = await fetch(`/api/admin/submissions?status=${statusTab}`, {
        cache: "no-store",
      });
      if (response.status === 401 || response.status === 403) {
        setAuthenticated(false);
        return;
      }
      const data = (await response.json()) as { items?: AdminSubmissionItem[]; error?: string };
      if (!response.ok) {
        setActionError(data.error ?? "Failed to load submissions.");
        return;
      }
      setItems(data.items ?? []);
    } catch {
      setActionError("Network error loading moderation queue.");
    } finally {
      setLoading(false);
    }
  }, [statusTab]);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    fetch(`/api/admin/submissions?status=${statusTab}`, { cache: "no-store" })
      .then(async (response) => {
        if (cancelled) return;
        if (response.status === 401 || response.status === 403) {
          setAuthenticated(false);
          return;
        }
        const data = (await response.json()) as { items?: AdminSubmissionItem[]; error?: string };
        if (!response.ok) {
          setActionError(data.error ?? "Failed to load submissions.");
          return;
        }
        setItems(data.items ?? []);
      })
      .catch(() => {
        if (!cancelled) setActionError("Network error loading moderation queue.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authenticated, statusTab]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; username?: string; error?: string };
      if (!res.ok) {
        setLoginError(data.error ?? "Sign-in failed.");
        return;
      }
      setAuthenticated(true);
      setUsernameDisplay(data.username ?? loginUsername);
      setLoginPassword("");
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setItems([]);
  }

  async function handleReview(
    id: string,
    action: "APPROVE" | "REJECT",
    editedPayload?: CarSubmissionPayload
  ) {
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await fetch(`/api/admin/submissions/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reviewNotes: reviewNotesById[id]?.trim() || undefined,
          editedPayload,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        result?: { status: string; createdVariantSlug: string | null };
      };
      if (!res.ok) {
        setActionError(data.error ?? "Review action failed.");
        return;
      }
      setEditingId(null);
      setEditDraft(null);
      setActionSuccess(
        data.result?.createdVariantSlug
          ? `Submission approved and published (${data.result.createdVariantSlug}).`
          : "Submission rejected."
      );
      await fetchSubmissions();
    } catch {
      setActionError("Network error executing review action.");
    }
  }

  if (!isAuthConfigured) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-amber-200 bg-amber-50 p-8 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
        <ShieldAlert className="h-10 w-10 text-amber-600 dark:text-amber-400" />
        <h1 className="mt-4 text-xl font-bold">Admin Credentials Required</h1>
        <p className="mt-2 text-sm">
          Moderation routes remain locked until you set single-admin authentication environment
          variables on this deployment:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs font-mono">
          <li>ADMIN_USERNAME</li>
          <li>ADMIN_PASSWORD_HASH (generate via `npx tsx scripts/hash-admin-password.ts`)</li>
          <li>ADMIN_SESSION_SECRET (min 24 random characters)</li>
        </ul>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
          <Lock className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Protected Moderation</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Admin Sign In</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Sign in to inspect pending car submissions, check official links, and approve or reject.
        </p>

        <form onSubmit={handleLogin} className="mt-6 space-y-4" data-testid="admin-login-form">
          {loginError ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {loginError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="admin-username"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              required
              autoComplete="username"
              value={loginUsername}
              onChange={(e) => setLoginUsername(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            data-testid="admin-login-submit"
          >
            {loggingIn ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Submission Moderation Queue
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Signed in as <span className="font-semibold">{usernameDisplay ?? "admin"}</span> ·
            Verify specs against external OEM links manually before publishing.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(["PENDING", "APPROVED", "REJECTED"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusTab(tab)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              statusTab === tab
                ? "bg-blue-700 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {actionError}
        </div>
      ) : null}

      {actionSuccess ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
          data-testid="admin-action-success"
        >
          {actionSuccess}
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500">Loading submissions...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
          No {statusTab.toLowerCase()} submissions right now.
        </div>
      ) : (
        <div className="space-y-5">
          {items.map((item) => {
            const p = item.payload;
            const isEditing = editingId === item.id && editDraft !== null;

            return (
              <article
                key={item.id}
                data-testid={`submission-card-${item.id}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {p
                        ? `${p.brandName} ${p.modelName} — ${p.variantName}`
                        : "Unparseable submission"}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Submitted {formatVerifiedDate(item.createdAt)} · Status:{" "}
                      <span className="font-semibold">{item.status}</span>
                      {item.submitterEmail ? ` · Submitter email: ${item.submitterEmail}` : ""}
                    </p>
                  </div>

                  {/* Plain non-fetched external link for manual moderator verification (SSRF safe) */}
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    Open Source Link <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Validation Warnings & Duplicate Flags */}
                {(item.warnings.length > 0 ||
                  item.duplicates.hasExactDuplicate ||
                  item.duplicates.similarMatches.length > 0) && (
                  <div className="mt-4 space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    {item.duplicates.hasExactDuplicate ? (
                      <p className="flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        Exact duplicate found in catalog: {item.duplicates.exactMatchSlug}
                      </p>
                    ) : null}

                    {item.duplicates.similarMatches.map((m) => (
                      <p key={m.variantSlug} className="flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        Similar catalog car:{" "}
                        <Link
                          href={`/compare?variants=${m.variantSlug}`}
                          className="font-semibold underline"
                        >
                          {m.label}
                        </Link>
                      </p>
                    ))}

                    {item.warnings.map((w, idx) => (
                      <p key={idx} className="flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        {w}
                      </p>
                    ))}
                  </div>
                )}

                {/* Submitted Values vs Inline Edit Form */}
                {p && !isEditing ? (
                  <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3 dark:bg-slate-950">
                    <div>
                      <span className="text-slate-500">Segment / Fuel / Gear</span>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {p.segment} · {p.fuelType} · {p.transmission}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Ex-Showroom Price</span>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {formatInrFull(p.exShowroomInr)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Approx. On-Road</span>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {p.onRoadDelhiInr ? formatInrFull(p.onRoadDelhiInr) : "Auto (~15% est.)"}
                      </p>
                    </div>
                    {Object.entries(p.features).length > 0 ? (
                      <div className="sm:col-span-3">
                        <span className="text-slate-500">Submitted Extra Specs</span>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {Object.entries(p.features).map(([key, val]) => (
                            <span
                              key={key}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                            >
                              {key}: <strong>{String(val)}</strong>
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {isEditing && editDraft ? (
                  <div className="mt-4 grid gap-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs sm:grid-cols-2 dark:border-blue-900 dark:bg-blue-950/20">
                    <label className="block">
                      <span className="font-semibold">Brand Name</span>
                      <input
                        type="text"
                        value={editDraft.brandName}
                        onChange={(e) => setEditDraft({ ...editDraft, brandName: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="font-semibold">Model Name</span>
                      <input
                        type="text"
                        value={editDraft.modelName}
                        onChange={(e) => setEditDraft({ ...editDraft, modelName: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="font-semibold">Variant Name</span>
                      <input
                        type="text"
                        value={editDraft.variantName}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, variantName: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="font-semibold">Ex-Showroom Price (INR)</span>
                      <input
                        type="number"
                        value={editDraft.exShowroomInr}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            exShowroomInr: Number(e.target.value) || 0,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="font-semibold">Segment</span>
                      <select
                        value={editDraft.segment}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, segment: e.target.value as Segment })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                      >
                        {SEGMENTS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="font-semibold">Fuel Type / Transmission</span>
                      <div className="mt-1 flex gap-2">
                        <select
                          value={editDraft.fuelType}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              fuelType: e.target.value as FuelType,
                            })
                          }
                          className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                        >
                          {FUEL_TYPES.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                        <select
                          value={editDraft.transmission}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              transmission: e.target.value as TransmissionType,
                            })
                          }
                          className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                        >
                          {TRANSMISSIONS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </label>
                  </div>
                ) : null}

                {item.status === "PENDING" && p ? (
                  <div className="mt-4 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                    <input
                      type="text"
                      placeholder="Optional moderator note (shown on rejection or recorded in audit)"
                      value={reviewNotesById[item.id] ?? ""}
                      onChange={(e) =>
                        setReviewNotesById((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      {!isEditing ? (
                        <button
                          type="button"
                          onClick={() => handleReview(item.id, "APPROVE")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                          data-testid={`approve-btn-${item.id}`}
                        >
                          <Check className="h-3.5 w-3.5" /> Approve &amp; Publish
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleReview(item.id, "APPROVE", editDraft ?? undefined)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <Check className="h-3.5 w-3.5" /> Save Edits &amp; Approve
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingId(null);
                            setEditDraft(null);
                          } else {
                            setEditingId(item.id);
                            setEditDraft({ ...p, features: { ...p.features } });
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        {isEditing ? "Cancel Edit" : "Edit Before Approve"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReview(item.id, "REJECT")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                        data-testid={`reject-btn-${item.id}`}
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ) : item.reviewNotes ? (
                  <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
                    <strong>Moderator notes:</strong> {item.reviewNotes}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
