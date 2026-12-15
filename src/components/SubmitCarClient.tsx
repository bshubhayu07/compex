"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Script from "next/script";
import { CheckCircle2, Info, ShieldCheck } from "lucide-react";
import { FEATURE_DEFINITIONS } from "@/data/features";
import {
  FEATURE_GROUPS,
  FEATURE_GROUP_LABELS,
  FUEL_TYPES,
  FUEL_TYPE_LABELS,
  SEGMENTS,
  SEGMENT_LABELS,
  TRANSMISSIONS,
  TRANSMISSION_LABELS,
  type FuelType,
  type Segment,
  type TransmissionType,
} from "@/lib/types";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset?: (widgetId: string) => void;
    };
  }
}

interface SubmitCarClientProps {
  brands: string[];
  initialQuery?: string;
  turnstileSiteKey: string;
  offlineTestMode: boolean;
}

// Required core fields handle these four directly at the top of the form
const CORE_HANDLED_KEYS = new Set([
  "ex_showroom_inr",
  "on_road_delhi_inr",
  "fuel_type",
  "transmission",
]);

export function SubmitCarClient({
  brands,
  initialQuery = "",
  turnstileSiteKey,
  offlineTestMode,
}: SubmitCarClientProps) {
  const [selectedBrand, setSelectedBrand] = useState<string>(brands[0] ?? "OTHER");
  const [customBrand, setCustomBrand] = useState<string>("");
  const [modelName, setModelName] = useState<string>(initialQuery);
  const [variantName, setVariantName] = useState<string>("");
  const [segment, setSegment] = useState<Segment>("SUV");
  const [bodyStyle, setBodyStyle] = useState<string>("");
  const [fuelType, setFuelType] = useState<FuelType>("PETROL");
  const [transmission, setTransmission] = useState<TransmissionType>("MT");
  const [exShowroomInr, setExShowroomInr] = useState<string>("");
  const [onRoadDelhiInr, setOnRoadDelhiInr] = useState<string>("");
  const [sourceUrl, setSourceUrl] = useState<string>("");
  const [submitterEmail, setSubmitterEmail] = useState<string>("");
  const [websiteHoneypot, setWebsiteHoneypot] = useState<string>("");
  const [featureValues, setFeatureValues] = useState<Record<string, string>>({});
  const [captchaToken, setCaptchaToken] = useState<string>(
    offlineTestMode ? "offline-test-token" : ""
  );
  const [scriptLoaded, setScriptLoaded] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldIssues, setFieldIssues] = useState<Array<{ path: string; message: string }>>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  const groupedOptionalFeatures = useMemo(() => {
    return FEATURE_GROUPS.map((group) => ({
      group,
      label: FEATURE_GROUP_LABELS[group],
      items: FEATURE_DEFINITIONS.filter((f) => f.group === group && !CORE_HANDLED_KEYS.has(f.key)),
    })).filter((g) => g.items.length > 0);
  }, []);

  useEffect(() => {
    if (offlineTestMode || !turnstileSiteKey || !scriptLoaded || !turnstileRef.current) {
      return;
    }
    if (typeof window === "undefined" || !window.turnstile) return;
    if (widgetIdRef.current) return;

    widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
      sitekey: turnstileSiteKey,
      callback: (token) => setCaptchaToken(token),
      "expired-callback": () => setCaptchaToken(""),
      "error-callback": () => setCaptchaToken(""),
    });
  }, [offlineTestMode, turnstileSiteKey, scriptLoaded]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setFieldIssues([]);

    const effectiveBrand = selectedBrand === "OTHER" ? customBrand.trim() : selectedBrand;
    if (!effectiveBrand) {
      setErrorMessage("Please choose a brand or enter a custom brand name.");
      return;
    }

    if (!offlineTestMode && !turnstileSiteKey) {
      setErrorMessage(
        "Submissions require Cloudflare Turnstile verification, which is not configured on this server yet."
      );
      return;
    }

    if (!captchaToken) {
      setErrorMessage("Please complete the human verification challenge before submitting.");
      return;
    }

    const cleanedFeatures: Record<string, string | number | boolean> = {};
    for (const def of FEATURE_DEFINITIONS) {
      if (CORE_HANDLED_KEYS.has(def.key)) continue;
      const raw = featureValues[def.key];
      if (!raw || raw.trim() === "") continue;
      if (def.dataType === "NUMBER") {
        const parsedNum = Number(raw);
        if (Number.isFinite(parsedNum)) {
          cleanedFeatures[def.key] = parsedNum;
        }
      } else if (def.dataType === "BOOLEAN") {
        if (raw === "true") cleanedFeatures[def.key] = true;
        else if (raw === "false") cleanedFeatures[def.key] = false;
      } else {
        cleanedFeatures[def.key] = raw.trim();
      }
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: effectiveBrand,
          modelName: modelName.trim(),
          variantName: variantName.trim(),
          segment,
          bodyStyle: bodyStyle.trim() || undefined,
          fuelType,
          transmission,
          exShowroomInr: Number(exShowroomInr),
          onRoadDelhiInr: onRoadDelhiInr.trim() ? Number(onRoadDelhiInr) : undefined,
          sourceUrl: sourceUrl.trim(),
          submitterEmail: submitterEmail.trim() || undefined,
          features: cleanedFeatures,
          website: websiteHoneypot,
          captchaToken,
        }),
      });

      const data = (await response.json()) as {
        message?: string;
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };

      if (!response.ok) {
        setErrorMessage(data.error ?? "Unable to submit car details.");
        setFieldIssues(data.issues ?? []);
        if (!offlineTestMode && widgetIdRef.current && window.turnstile?.reset) {
          window.turnstile.reset(widgetIdRef.current);
          setCaptchaToken("");
        }
        return;
      }

      setSuccessMessage(data.message ?? "Thanks! We'll review it and add it once verified.");
    } catch {
      setErrorMessage("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (successMessage) {
    return (
      <div
        className="mx-auto max-w-2xl rounded-3xl border border-emerald-200 bg-emerald-50/70 p-8 text-center dark:border-emerald-900/60 dark:bg-emerald-950/30"
        data-testid="submission-success"
      >
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{successMessage}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Your submission has been placed in our moderation queue (<code>PENDING</code>). It will
          only appear in search and comparisons after an admin verifies it against the official
          source link.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/browse"
            className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Back to Browse
          </Link>
          <button
            type="button"
            onClick={() => {
              setSuccessMessage(null);
              setModelName("");
              setVariantName("");
              setExShowroomInr("");
              setOnRoadDelhiInr("");
              setSourceUrl("");
              setFeatureValues({});
            }}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Submit Another Car
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      data-testid="submit-car-form"
    >
      {!offlineTestMode && turnstileSiteKey ? (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onLoad={() => setScriptLoaded(true)}
        />
      ) : null}

      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Admin-verified before publishing
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Submit a Missing Car or Variant
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Help expand CarCompare India. Provide official specs and a manufacturer brochure/product
          URL (<code>https://</code>). Submissions stay hidden until verified by a moderator.
        </p>
      </div>

      {/* Honeypot hidden from real users & assistive tools */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="website-field">Website (leave empty)</label>
        <input
          id="website-field"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={websiteHoneypot}
          onChange={(e) => setWebsiteHoneypot(e.target.value)}
        />
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <p className="font-semibold">{errorMessage}</p>
          {fieldIssues.length > 0 ? (
            <ul className="mt-2 list-disc pl-5 text-xs">
              {fieldIssues.map((issue, idx) => (
                <li key={`${issue.path}-${idx}`}>
                  {issue.path ? `${issue.path}: ` : ""}
                  {issue.message}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {/* Core Required Fields */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          1. Essential Vehicle Details{" "}
          <span className="text-xs font-normal text-slate-500">(Required)</span>
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="brand-select"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Brand *
            </label>
            <select
              id="brand-select"
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              required
            >
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              <option value="OTHER">Other (Enter Brand Name)</option>
            </select>
          </div>

          {selectedBrand === "OTHER" ? (
            <div>
              <label
                htmlFor="custom-brand"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
              >
                Custom Brand Name *
              </label>
              <input
                id="custom-brand"
                type="text"
                required
                placeholder="e.g., BYD, Citroen, Jeep"
                value={customBrand}
                onChange={(e) => setCustomBrand(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          ) : null}

          <div>
            <label
              htmlFor="model-name"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Model Name *
            </label>
            <input
              id="model-name"
              type="text"
              required
              placeholder="e.g., Curvv EV, Windsor EV"
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="variant-name"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Variant Name *
            </label>
            <input
              id="variant-name"
              type="text"
              required
              placeholder="e.g., Empowered+ A 55 kWh"
              value={variantName}
              onChange={(e) => setVariantName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="segment-select"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Segment *
            </label>
            <select
              id="segment-select"
              value={segment}
              onChange={(e) => setSegment(e.target.value as Segment)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {SEGMENTS.map((seg) => (
                <option key={seg} value={seg}>
                  {SEGMENT_LABELS[seg]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="body-style"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Body Style (Optional)
            </label>
            <input
              id="body-style"
              type="text"
              placeholder="e.g., Compact Coupe SUV, 7-Seater MPV"
              value={bodyStyle}
              onChange={(e) => setBodyStyle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="fuel-select"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Fuel Type *
            </label>
            <select
              id="fuel-select"
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value as FuelType)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {FUEL_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {FUEL_TYPE_LABELS[ft]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="transmission-select"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Transmission *
            </label>
            <select
              id="transmission-select"
              value={transmission}
              onChange={(e) => setTransmission(e.target.value as TransmissionType)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {TRANSMISSIONS.map((tr) => (
                <option key={tr} value={tr}>
                  {TRANSMISSION_LABELS[tr]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="ex-showroom"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Ex-Showroom Price (INR) *
            </label>
            <input
              id="ex-showroom"
              type="number"
              min={100000}
              max={100000000}
              required
              placeholder="e.g., 1749000"
              value={exShowroomInr}
              onChange={(e) => setExShowroomInr(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="on-road"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Approx. On-Road Price Delhi (INR, Optional)
            </label>
            <input
              id="on-road"
              type="number"
              min={100000}
              max={120000000}
              placeholder="e.g., 1995000"
              value={onRoadDelhiInr}
              onChange={(e) => setOnRoadDelhiInr(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="source-url"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Official Source URL (Manufacturer Page or Brochure) *
            </label>
            <input
              id="source-url"
              type="url"
              required
              placeholder="https://cars.tatamotors.com/curvv/ice.html"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="submitter-email"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Your Email (Optional — only used to notify you once reviewed)
            </label>
            <input
              id="submitter-email"
              type="email"
              placeholder="you@example.com"
              value={submitterEmail}
              onChange={(e) => setSubmitterEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>
      </section>

      {/* Feature-Driven Optional Attributes */}
      <section className="space-y-6 border-t border-slate-200 pt-6 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            2. Standard Specifications{" "}
            <span className="text-xs font-normal text-slate-500">
              (Optional — fill whatever you know)
            </span>
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Fields below mirror our database feature matrix. Blank entries stay &ldquo;Not
            available&rdquo; until verified.
          </p>
        </div>

        <div className="space-y-6">
          {groupedOptionalFeatures.map((section) => (
            <div
              key={section.group}
              className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-200">
                {section.label}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {section.items.map((def) => {
                  const val = featureValues[def.key] ?? "";
                  const inputId = `feat-${def.key}`;
                  return (
                    <div key={def.key}>
                      <label
                        htmlFor={inputId}
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        {def.label}
                        {def.unit ? ` (${def.unit})` : ""}
                      </label>
                      {def.dataType === "BOOLEAN" ? (
                        <select
                          id={inputId}
                          value={val}
                          onChange={(e) =>
                            setFeatureValues((prev) => ({ ...prev, [def.key]: e.target.value }))
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        >
                          <option value="">Not specified</option>
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      ) : def.dataType === "NUMBER" ? (
                        <input
                          id={inputId}
                          type="number"
                          step="any"
                          value={val}
                          onChange={(e) =>
                            setFeatureValues((prev) => ({ ...prev, [def.key]: e.target.value }))
                          }
                          placeholder={def.unit ?? "Value"}
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      ) : (
                        <input
                          id={inputId}
                          type="text"
                          value={val}
                          onChange={(e) =>
                            setFeatureValues((prev) => ({ ...prev, [def.key]: e.target.value }))
                          }
                          placeholder={def.description.slice(0, 42)}
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Captcha & Privacy Notice */}
      <section className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800">
        {offlineTestMode ? (
          <div
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            data-testid="turnstile-test-mode"
          >
            Captcha check running in local offline test mode (
            <code>TURNSTILE_OFFLINE_TEST_MODE=1</code>).
          </div>
        ) : turnstileSiteKey ? (
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Human Verification *
            </p>
            <div ref={turnstileRef} />
          </div>
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <strong>Notice:</strong> Cloudflare Turnstile is not configured on this environment yet
            (<code>NEXT_PUBLIC_TURNSTILE_SITE_KEY</code> / <code>TURNSTILE_SECRET_KEY</code>). Live
            submissions stay disabled until keys are added.
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-4 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-400">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
          <p>
            <strong>Privacy note:</strong> To prevent automated spam, we store a non-reversible
            cryptographic hash (<code>HMAC-SHA256</code>) of your IP address rather than your raw
            IP. Your optional email is used solely to share review status updates and is never
            published. Submitted links are inspected manually by moderators and never auto-fetched
            by our servers.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Link
            href="/browse"
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:opacity-60"
            data-testid="submit-car-button"
          >
            {submitting ? "Submitting for review..." : "Submit for Admin Review"}
          </button>
        </div>
      </section>
    </form>
  );
}
