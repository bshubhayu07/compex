import fs from "node:fs";
import path from "node:path";
import { MODELS_SEED, type ModelSeedInput } from "../src/data/cars-seed-data";

const OUTPUT_DIR = path.resolve(process.cwd(), "public", "images", "cars");

const BRAND_ACCENTS: Record<string, { primary: string; secondary: string; badge: string }> = {
  "maruti-suzuki": { primary: "#1d4ed8", secondary: "#0f172a", badge: "#3b82f6" },
  hyundai: { primary: "#0369a1", secondary: "#0c4a6e", badge: "#38bdf8" },
  kia: { primary: "#be123c", secondary: "#18181b", badge: "#f43f5e" },
  tata: { primary: "#0f766e", secondary: "#042f2e", badge: "#14b8a6" },
  mahindra: { primary: "#b91c1c", secondary: "#1c1917", badge: "#ef4444" },
  toyota: { primary: "#dc2626", secondary: "#1e293b", badge: "#f87171" },
  honda: { primary: "#991b1b", secondary: "#111827", badge: "#ef4444" },
  mg: { primary: "#b45309", secondary: "#1c1917", badge: "#f59e0b" },
  skoda: { primary: "#15803d", secondary: "#052e16", badge: "#22c55e" },
  volkswagen: { primary: "#1e40af", secondary: "#0f172a", badge: "#60a5fa" },
  renault: { primary: "#ca8a04", secondary: "#1c1917", badge: "#facc15" },
  nissan: { primary: "#9f1239", secondary: "#18181b", badge: "#fb7185" },
  byd: { primary: "#0284c7", secondary: "#082f49", badge: "#38bdf8" },
};

function getSilhouettePath(segment: ModelSeedInput["segment"]): {
  body: string;
  cabin: string;
  wheels: [number, number];
} {
  if (segment === "SUV") {
    return {
      body: "M 92 212 L 106 168 L 166 156 L 218 112 L 352 110 L 414 148 L 434 176 L 436 212 Z",
      cabin: "M 182 152 L 222 118 L 344 118 L 392 150 Z",
      wheels: [164, 376],
    };
  }
  if (segment === "MUV") {
    return {
      body: "M 86 214 L 100 166 L 154 152 L 194 106 L 398 106 L 426 146 L 436 184 L 436 214 Z",
      cabin: "M 168 150 L 200 114 L 388 114 L 410 148 Z",
      wheels: [158, 376],
    };
  }
  return {
    body: "M 82 214 L 96 176 L 166 162 L 220 120 L 336 120 L 398 156 L 438 172 L 438 214 Z",
    cabin: "M 184 158 L 226 126 L 328 126 L 378 156 Z",
    wheels: [160, 376],
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildSvg(model: ModelSeedInput): string {
  const palette = BRAND_ACCENTS[model.brandSlug] ?? {
    primary: "#2563eb",
    secondary: "#0f172a",
    badge: "#60a5fa",
  };
  const shape = getSilhouettePath(model.segment);
  const titleText = escapeXml(model.name);
  const bodyStyleText = escapeXml(model.bodyStyle);
  const segmentText = escapeXml(model.segment === "MUV" ? "MUV / MPV" : model.segment);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 300" width="520" height="300" role="img" aria-label="${titleText} ${bodyStyleText}">
  <defs>
    <linearGradient id="bg-${model.slug}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.secondary}" />
      <stop offset="100%" stop-color="#090d16" />
    </linearGradient>
    <linearGradient id="body-${model.slug}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.badge}" />
      <stop offset="55%" stop-color="${palette.primary}" />
      <stop offset="100%" stop-color="#1e293b" />
    </linearGradient>
    <radialGradient id="floor-${model.slug}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${palette.badge}" stop-opacity="0.28" />
      <stop offset="100%" stop-color="${palette.secondary}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="520" height="300" rx="18" fill="url(#bg-${model.slug})" />
  <ellipse cx="260" cy="236" rx="190" ry="26" fill="url(#floor-${model.slug})" />
  <line x1="56" y1="234" x2="464" y2="234" stroke="#334155" stroke-width="1.5" stroke-opacity="0.65" />
  <rect x="24" y="22" width="84" height="26" rx="13" fill="${palette.primary}" fill-opacity="0.32" stroke="${palette.badge}" stroke-opacity="0.55" />
  <text x="66" y="39" text-anchor="middle" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" letter-spacing="0.8">${segmentText}</text>
  <text x="496" y="40" text-anchor="end" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600">${bodyStyleText}</text>
  <path d="${shape.body}" fill="url(#body-${model.slug})" stroke="#e2e8f0" stroke-opacity="0.28" stroke-width="2" stroke-linejoin="round" />
  <path d="${shape.cabin}" fill="#0f172a" fill-opacity="0.72" stroke="#94a3b8" stroke-opacity="0.35" stroke-width="1.5" />
  <circle cx="${shape.wheels[0]}" cy="216" r="28" fill="#090d16" stroke="#cbd5e1" stroke-width="3" />
  <circle cx="${shape.wheels[0]}" cy="216" r="14" fill="#1e293b" stroke="${palette.badge}" stroke-width="2" />
  <circle cx="${shape.wheels[1]}" cy="216" r="28" fill="#090d16" stroke="#cbd5e1" stroke-width="3" />
  <circle cx="${shape.wheels[1]}" cy="216" r="14" fill="#1e293b" stroke="${palette.badge}" stroke-width="2" />
  <text x="26" y="276" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700">${titleText}</text>
</svg>
`;
}

function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  for (const model of MODELS_SEED) {
    const fileName = path.basename(model.imageUrl);
    const outPath = path.join(OUTPUT_DIR, fileName);
    fs.writeFileSync(outPath, buildSvg(model), "utf8");
  }
  console.log(`Generated ${MODELS_SEED.length} car SVG assets in ${OUTPUT_DIR}`);
}

main();
