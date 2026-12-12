"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import type { FuelType, Segment } from "@/lib/types";

export interface CompareTrayItem {
  slug: string;
  modelSlug: string;
  modelName: string;
  brandName: string;
  variantName: string;
  segment: Segment;
  exShowroomInr: number;
  fuelType: FuelType;
  imageUrl: string;
}

interface CompareContextValue {
  items: CompareTrayItem[];
  isHydrated: boolean;
  trayMessage: string | null;
  addOrToggleItem: (item: CompareTrayItem) => void;
  removeItem: (slug: string) => void;
  clearItems: () => void;
  isSelected: (slug: string) => boolean;
}

const STORAGE_KEY = "carcompare_india_tray_v1";
const TRAY_EVENT = "carcompare-tray-change";
const MAX_COMPARE_ITEMS = 4;
const EMPTY_ITEMS: CompareTrayItem[] = [];

let cachedRaw: string | null = null;
let cachedParsed: CompareTrayItem[] = EMPTY_ITEMS;

const CompareContext = createContext<CompareContextValue | null>(null);

function sanitizeStoredItems(raw: unknown): CompareTrayItem[] {
  if (!Array.isArray(raw)) return EMPTY_ITEMS;
  const valid: CompareTrayItem[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    if (
      typeof obj.slug === "string" &&
      /^[a-z0-9-]+$/.test(obj.slug) &&
      typeof obj.modelSlug === "string" &&
      typeof obj.modelName === "string" &&
      typeof obj.brandName === "string" &&
      typeof obj.variantName === "string" &&
      (obj.segment === "SUV" || obj.segment === "MUV" || obj.segment === "SEDAN") &&
      typeof obj.exShowroomInr === "number" &&
      typeof obj.fuelType === "string" &&
      typeof obj.imageUrl === "string" &&
      !seen.has(obj.slug)
    ) {
      seen.add(obj.slug);
      valid.push(obj as unknown as CompareTrayItem);
      if (valid.length >= MAX_COMPARE_ITEMS) break;
    }
  }
  return valid;
}

function getSnapshot(): CompareTrayItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    cachedParsed = raw ? sanitizeStoredItems(JSON.parse(raw)) : EMPTY_ITEMS;
    return cachedParsed;
  } catch {
    return EMPTY_ITEMS;
  }
}

function getServerSnapshot(): CompareTrayItem[] {
  return EMPTY_ITEMS;
}

function subscribe(callback: () => void): () => void {
  const onChange = () => callback();
  window.addEventListener("storage", onChange);
  window.addEventListener(TRAY_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(TRAY_EVENT, onChange);
  };
}

function writeItems(next: CompareTrayItem[]): void {
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedParsed = next;
    window.dispatchEvent(new Event(TRAY_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [trayMessage, setTrayMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!trayMessage) return;
    const timer = window.setTimeout(() => setTrayMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [trayMessage]);

  const addOrToggleItem = useCallback((item: CompareTrayItem) => {
    const current = getSnapshot();
    const exists = current.some((i) => i.slug === item.slug);
    if (exists) {
      writeItems(current.filter((i) => i.slug !== item.slug));
      setTrayMessage(null);
      return;
    }
    if (current.length >= MAX_COMPARE_ITEMS) {
      setTrayMessage("Maximum 4 cars can be compared side by side.");
      return;
    }
    setTrayMessage(null);
    writeItems([...current, item]);
  }, []);

  const removeItem = useCallback((slug: string) => {
    const current = getSnapshot();
    writeItems(current.filter((i) => i.slug !== slug));
    setTrayMessage(null);
  }, []);

  const clearItems = useCallback(() => {
    writeItems(EMPTY_ITEMS);
    setTrayMessage(null);
  }, []);

  const isSelected = useCallback(
    (slug: string) => items.some((item) => item.slug === slug),
    [items]
  );

  return (
    <CompareContext.Provider
      value={{
        items,
        isHydrated,
        trayMessage,
        addOrToggleItem,
        removeItem,
        clearItems,
        isSelected,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompareTray(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error("useCompareTray must be used inside CompareProvider");
  }
  return ctx;
}
