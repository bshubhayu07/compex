import fs from "node:fs";
import path from "node:path";
import { MODELS_SEED, type ModelSeedInput } from "../src/data/cars-seed-data";

const OUTPUT_DIR = path.resolve(process.cwd(), "public", "images", "cars");

type BodyArchetype =
  | "compact-suv"
  | "midsize-suv"
  | "large-suv"
  | "compact-mpv"
  | "family-mpv"
  | "luxury-mpv"
  | "compact-sedan"
  | "midsize-sedan"
  | "executive-sedan";

interface ModelStyle {
  paintLight: string;
  paintMid: string;
  paintDark: string;
  accent: string;
  rimAccent: string;
  archetype: BodyArchetype;
  isEv?: boolean;
}

const MODEL_STYLES: Record<string, ModelStyle> = {
  // SUVs
  "maruti-suzuki-brezza": {
    paintLight: "#60a5fa",
    paintMid: "#1d4ed8",
    paintDark: "#0f2557",
    accent: "#93c5fd",
    rimAccent: "#cbd5e1",
    archetype: "compact-suv",
  },
  "maruti-suzuki-grand-vitara": {
    paintLight: "#38bdf8",
    paintMid: "#0369a1",
    paintDark: "#082f49",
    accent: "#7dd3fc",
    rimAccent: "#e2e8f0",
    archetype: "midsize-suv",
  },
  "hyundai-creta": {
    paintLight: "#34d399",
    paintMid: "#047857",
    paintDark: "#022c22",
    accent: "#6ee7b7",
    rimAccent: "#e2e8f0",
    archetype: "midsize-suv",
  },
  "hyundai-venue": {
    paintLight: "#fb7185",
    paintMid: "#be123c",
    paintDark: "#4c0519",
    accent: "#fda4af",
    rimAccent: "#e2e8f0",
    archetype: "compact-suv",
  },
  "kia-seltos": {
    paintLight: "#a3e635",
    paintMid: "#4d7c0f",
    paintDark: "#1a2e05",
    accent: "#bef264",
    rimAccent: "#f43f5e",
    archetype: "midsize-suv",
  },
  "kia-sonet": {
    paintLight: "#f87171",
    paintMid: "#b91c1c",
    paintDark: "#450a0a",
    accent: "#fca5a5",
    rimAccent: "#f87171",
    archetype: "compact-suv",
  },
  "tata-nexon": {
    paintLight: "#a78bfa",
    paintMid: "#6d28d9",
    paintDark: "#2e1065",
    accent: "#c4b5fd",
    rimAccent: "#a78bfa",
    archetype: "compact-suv",
    isEv: true,
  },
  "mahindra-xuv-3xo": {
    paintLight: "#fbbf24",
    paintMid: "#d97706",
    paintDark: "#451a03",
    accent: "#fde68a",
    rimAccent: "#e2e8f0",
    archetype: "compact-suv",
  },
  "mahindra-xuv700": {
    paintLight: "#60a5fa",
    paintMid: "#1e40af",
    paintDark: "#0c183b",
    accent: "#93c5fd",
    rimAccent: "#93c5fd",
    archetype: "large-suv",
  },
  "toyota-urban-cruiser-hyryder": {
    paintLight: "#f87171",
    paintMid: "#991b1b",
    paintDark: "#3b0a0a",
    accent: "#fca5a5",
    rimAccent: "#e2e8f0",
    archetype: "midsize-suv",
  },
  "honda-elevate": {
    paintLight: "#fb923c",
    paintMid: "#c2410c",
    paintDark: "#431407",
    accent: "#fdba74",
    rimAccent: "#e2e8f0",
    archetype: "midsize-suv",
  },
  "mg-astor": {
    paintLight: "#cbd5e1",
    paintMid: "#64748b",
    paintDark: "#1e293b",
    accent: "#f87171",
    rimAccent: "#ef4444",
    archetype: "midsize-suv",
  },
  "skoda-kushaq": {
    paintLight: "#4ade80",
    paintMid: "#15803d",
    paintDark: "#052e16",
    accent: "#86efac",
    rimAccent: "#e2e8f0",
    archetype: "midsize-suv",
  },
  "volkswagen-taigun": {
    paintLight: "#facc15",
    paintMid: "#ca8a04",
    paintDark: "#422006",
    accent: "#fef08a",
    rimAccent: "#ef4444",
    archetype: "midsize-suv",
  },
  "renault-kiger": {
    paintLight: "#38bdf8",
    paintMid: "#0284c7",
    paintDark: "#082f49",
    accent: "#facc15",
    rimAccent: "#cbd5e1",
    archetype: "compact-suv",
  },
  "nissan-magnite": {
    paintLight: "#fb923c",
    paintMid: "#b45309",
    paintDark: "#451a03",
    accent: "#fed7aa",
    rimAccent: "#e2e8f0",
    archetype: "compact-suv",
  },

  // MUVs
  "renault-triber": {
    paintLight: "#60a5fa",
    paintMid: "#2563eb",
    paintDark: "#172554",
    accent: "#facc15",
    rimAccent: "#cbd5e1",
    archetype: "compact-mpv",
  },
  "maruti-suzuki-ertiga": {
    paintLight: "#f87171",
    paintMid: "#991b1b",
    paintDark: "#3b0a0a",
    accent: "#fecaca",
    rimAccent: "#cbd5e1",
    archetype: "family-mpv",
  },
  "toyota-rumion": {
    paintLight: "#94a3b8",
    paintMid: "#475569",
    paintDark: "#0f172a",
    accent: "#e2e8f0",
    rimAccent: "#cbd5e1",
    archetype: "family-mpv",
  },
  "maruti-suzuki-xl6": {
    paintLight: "#38bdf8",
    paintMid: "#0369a1",
    paintDark: "#0c4a6e",
    accent: "#7dd3fc",
    rimAccent: "#e2e8f0",
    archetype: "family-mpv",
  },
  "kia-carens": {
    paintLight: "#818cf8",
    paintMid: "#3730a3",
    paintDark: "#1e1b4b",
    accent: "#a5b4fc",
    rimAccent: "#e2e8f0",
    archetype: "family-mpv",
  },
  "toyota-innova-crysta": {
    paintLight: "#cbd5e1",
    paintMid: "#475569",
    paintDark: "#0f172a",
    accent: "#f8fafc",
    rimAccent: "#cbd5e1",
    archetype: "family-mpv",
  },
  "toyota-innova-hycross": {
    paintLight: "#64748b",
    paintMid: "#1e293b",
    paintDark: "#020617",
    accent: "#38bdf8",
    rimAccent: "#38bdf8",
    archetype: "family-mpv",
  },
  "maruti-suzuki-invicto": {
    paintLight: "#60a5fa",
    paintMid: "#1e3a8a",
    paintDark: "#090d16",
    accent: "#93c5fd",
    rimAccent: "#93c5fd",
    archetype: "family-mpv",
  },
  "byd-emax-7": {
    paintLight: "#22d3ee",
    paintMid: "#0e7490",
    paintDark: "#083344",
    accent: "#67e8f9",
    rimAccent: "#22d3ee",
    archetype: "family-mpv",
    isEv: true,
  },
  "kia-carnival": {
    paintLight: "#94a3b8",
    paintMid: "#334155",
    paintDark: "#020617",
    accent: "#e2e8f0",
    rimAccent: "#e2e8f0",
    archetype: "luxury-mpv",
  },

  // Sedans
  "tata-tigor": {
    paintLight: "#2dd4bf",
    paintMid: "#0f766e",
    paintDark: "#042f2e",
    accent: "#5eead4",
    rimAccent: "#5eead4",
    archetype: "compact-sedan",
  },
  "hyundai-aura": {
    paintLight: "#60a5fa",
    paintMid: "#1d4ed8",
    paintDark: "#172554",
    accent: "#93c5fd",
    rimAccent: "#cbd5e1",
    archetype: "compact-sedan",
  },
  "maruti-suzuki-dzire": {
    paintLight: "#fb7185",
    paintMid: "#be123c",
    paintDark: "#4c0519",
    accent: "#fda4af",
    rimAccent: "#e2e8f0",
    archetype: "compact-sedan",
  },
  "honda-amaze": {
    paintLight: "#94a3b8",
    paintMid: "#475569",
    paintDark: "#0f172a",
    accent: "#cbd5e1",
    rimAccent: "#e2e8f0",
    archetype: "compact-sedan",
  },
  "skoda-slavia": {
    paintLight: "#60a5fa",
    paintMid: "#1d4ed8",
    paintDark: "#0f172a",
    accent: "#bfdbfe",
    rimAccent: "#e2e8f0",
    archetype: "midsize-sedan",
  },
  "volkswagen-virtus": {
    paintLight: "#f87171",
    paintMid: "#b91c1c",
    paintDark: "#450a0a",
    accent: "#fca5a5",
    rimAccent: "#ef4444",
    archetype: "midsize-sedan",
  },
  "hyundai-verna": {
    paintLight: "#e2e8f0",
    paintMid: "#64748b",
    paintDark: "#0f172a",
    accent: "#38bdf8",
    rimAccent: "#ef4444",
    archetype: "midsize-sedan",
  },
  "honda-city": {
    paintLight: "#f87171",
    paintMid: "#991b1b",
    paintDark: "#3b0a0a",
    accent: "#60a5fa",
    rimAccent: "#e2e8f0",
    archetype: "midsize-sedan",
  },
  "toyota-camry": {
    paintLight: "#cbd5e1",
    paintMid: "#334155",
    paintDark: "#020617",
    accent: "#60a5fa",
    rimAccent: "#cbd5e1",
    archetype: "executive-sedan",
  },
  "byd-seal": {
    paintLight: "#38bdf8",
    paintMid: "#0284c7",
    paintDark: "#082f49",
    accent: "#7dd3fc",
    rimAccent: "#38bdf8",
    archetype: "executive-sedan",
    isEv: true,
  },
};

interface Geometry {
  lowerBody: string;
  upperHighlight: string;
  glassHouse: string;
  pillarA: string;
  pillarB: string;
  headlamp: string;
  taillamp: string;
  creaseLine: string;
  cladding: string;
  roofRails: string;
  frontWheel: [number, number, number];
  rearWheel: [number, number, number];
}

function getGeometry(archetype: BodyArchetype): Geometry {
  switch (archetype) {
    case "compact-suv":
      return {
        lowerBody:
          "M 76 206 C 72 192, 76 170, 92 162 L 154 148 L 196 106 C 204 98, 218 96, 232 96 L 348 96 C 366 96, 382 104, 396 122 L 424 150 C 440 156, 446 172, 444 196 L 434 208 L 398 208 C 396 184, 344 184, 342 208 L 178 208 C 176 184, 124 184, 122 208 Z",
        upperHighlight: "M 96 164 L 160 150 L 398 148 L 432 164 L 410 172 L 108 172 Z",
        glassHouse:
          "M 176 146 L 204 108 C 210 103, 220 102, 230 102 L 344 102 C 358 102, 370 108, 384 124 L 398 142 Z",
        pillarA: "M 262 102 L 268 102 L 264 144 L 258 144 Z",
        pillarB: "M 332 102 L 338 102 L 340 142 L 334 142 Z",
        headlamp: "M 80 172 L 110 164 L 114 174 L 82 180 Z",
        taillamp: "M 418 156 L 442 162 L 440 174 L 414 168 Z",
        creaseLine: "M 122 178 Q 260 172 414 172",
        cladding:
          "M 78 200 L 122 200 C 126 180, 174 180, 178 200 L 342 200 C 346 180, 394 180, 398 200 L 438 200 L 434 208 L 76 208 Z",
        roofRails: "M 218 95 L 348 95",
        frontWheel: [150, 210, 32],
        rearWheel: [370, 210, 32],
      };
    case "midsize-suv":
    case "large-suv":
      return {
        lowerBody:
          "M 66 208 C 62 192, 68 168, 88 158 L 164 146 L 208 102 C 218 94, 234 92, 250 92 L 376 92 C 394 92, 412 102, 424 126 L 442 152 C 454 160, 458 178, 454 198 L 442 210 L 404 210 C 402 182, 346 182, 344 210 L 176 210 C 174 182, 118 182, 116 210 Z",
        upperHighlight: "M 92 160 L 170 148 L 424 148 L 448 164 L 418 172 L 106 172 Z",
        glassHouse:
          "M 182 144 L 216 104 C 224 99, 236 98, 248 98 L 370 98 C 384 98, 398 106, 412 126 L 424 142 Z",
        pillarA: "M 272 98 L 279 98 L 276 144 L 269 144 Z",
        pillarB: "M 346 98 L 353 98 L 356 142 L 349 142 Z",
        headlamp: "M 70 168 L 108 160 L 112 172 L 72 178 Z",
        taillamp: "M 426 154 L 452 160 L 449 174 L 420 166 Z",
        creaseLine: "M 118 176 Q 272 168 424 170",
        cladding:
          "M 68 200 L 116 200 C 120 178, 172 178, 176 200 L 344 200 C 348 178, 400 178, 404 200 L 450 200 L 444 210 L 68 210 Z",
        roofRails: "M 228 91 L 376 91",
        frontWheel: [146, 212, 34],
        rearWheel: [374, 212, 34],
      };
    case "compact-mpv":
    case "family-mpv":
    case "luxury-mpv":
      return {
        lowerBody:
          "M 66 210 C 64 194, 70 168, 90 158 L 150 144 L 188 98 C 198 90, 212 88, 228 88 L 398 88 C 414 88, 428 98, 436 120 L 448 156 C 454 172, 454 192, 446 210 L 404 210 C 402 184, 348 184, 346 210 L 176 210 C 174 184, 120 184, 118 210 Z",
        upperHighlight: "M 96 158 L 158 146 L 424 146 L 444 162 L 418 170 L 104 170 Z",
        glassHouse:
          "M 166 142 L 196 100 C 204 95, 214 94, 226 94 L 392 94 C 404 94, 414 102, 422 122 L 430 140 Z",
        pillarA: "M 254 94 L 261 94 L 258 142 L 251 142 Z",
        pillarB: "M 342 94 L 349 94 L 352 140 L 345 140 Z",
        headlamp: "M 70 170 L 106 162 L 110 172 L 72 178 Z",
        taillamp: "M 426 150 L 448 158 L 446 174 L 422 164 Z",
        creaseLine: "M 118 176 Q 272 172 426 170",
        cladding:
          "M 68 202 L 118 202 C 122 182, 172 182, 176 202 L 346 202 C 350 182, 400 182, 404 202 L 448 202 L 444 210 L 68 210 Z",
        roofRails: "M 214 87 L 398 87",
        frontWheel: [147, 212, 31],
        rearWheel: [375, 212, 31],
      };
    case "compact-sedan":
    case "midsize-sedan":
    case "executive-sedan":
    default:
      return {
        lowerBody:
          "M 62 210 C 60 194, 68 174, 88 166 L 166 150 L 214 110 C 224 103, 238 102, 254 102 L 340 102 C 358 102, 376 112, 404 142 L 442 156 C 454 162, 458 180, 454 200 L 444 210 L 404 210 C 402 184, 348 184, 346 210 L 176 210 C 174 184, 120 184, 118 210 Z",
        upperHighlight: "M 92 168 L 174 152 L 404 148 L 442 162 L 418 170 L 104 174 Z",
        glassHouse:
          "M 184 148 L 220 112 C 228 108, 240 107, 252 107 L 336 107 C 350 107, 366 115, 386 142 L 392 146 Z",
        pillarA: "M 270 107 L 276 107 L 272 147 L 266 147 Z",
        pillarB: "M 332 107 L 338 107 L 342 146 L 336 146 Z",
        headlamp: "M 68 174 L 108 166 L 112 176 L 70 182 Z",
        taillamp: "M 424 156 L 452 162 L 450 174 L 420 168 Z",
        creaseLine: "M 118 180 Q 268 170 426 168",
        cladding:
          "M 66 204 L 118 204 C 122 184, 172 184, 176 204 L 346 204 C 350 184, 400 184, 404 204 L 448 204 L 444 210 L 66 210 Z",
        roofRails: "",
        frontWheel: [147, 212, 31],
        rearWheel: [375, 212, 31],
      };
  }
}

function renderAlloyWheel(cx: number, cy: number, r: number, rimAccent: string): string {
  const spokes = [0, 72, 144, 216, 288]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x2 = (cx + Math.cos(rad) * (r * 0.54)).toFixed(1);
      const y2 = (cy + Math.sin(rad) * (r * 0.54)).toFixed(1);
      return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="#e2e8f0" stroke-width="2.4" stroke-linecap="round" />`;
    })
    .join("");

  return `
  <g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#090d16" />
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.72).toFixed(1)}" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5" />
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.56).toFixed(1)}" fill="#0f172a" />
    <path d="M ${cx + 4} ${cy - 8} A 10 10 0 0 1 ${cx + 8} ${cy + 6}" fill="none" stroke="${rimAccent}" stroke-width="2.5" stroke-linecap="round" opacity="0.85" />
    ${spokes}
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.19).toFixed(1)}" fill="#cbd5e1" stroke="#334155" stroke-width="1" />
  </g>`;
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
  const style: ModelStyle = MODEL_STYLES[model.slug] ?? {
    paintLight: "#60a5fa",
    paintMid: "#1d4ed8",
    paintDark: "#0f172a",
    accent: "#93c5fd",
    rimAccent: "#cbd5e1",
    archetype:
      model.segment === "SUV"
        ? "midsize-suv"
        : model.segment === "MUV"
          ? "family-mpv"
          : "midsize-sedan",
  };
  const g = getGeometry(style.archetype);
  const titleText = escapeXml(model.name);
  const bodyStyleText = escapeXml(model.bodyStyle);
  const segmentText = escapeXml(model.segment === "MUV" ? "MUV / MPV" : model.segment);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 300" width="520" height="300" role="img" aria-label="${titleText} ${bodyStyleText}">
  <defs>
    <linearGradient id="bg-${model.slug}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b1220" />
      <stop offset="55%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#05080f" />
    </linearGradient>
    <radialGradient id="spot-${model.slug}" cx="50%" cy="46%" r="55%">
      <stop offset="0%" stop-color="${style.paintMid}" stop-opacity="0.34" />
      <stop offset="65%" stop-color="${style.paintDark}" stop-opacity="0.14" />
      <stop offset="100%" stop-color="#05080f" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="paint-${model.slug}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${style.paintLight}" />
      <stop offset="48%" stop-color="${style.paintMid}" />
      <stop offset="100%" stop-color="${style.paintDark}" />
    </linearGradient>
    <linearGradient id="glass-${model.slug}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#334155" stop-opacity="0.88" />
      <stop offset="50%" stop-color="#0f172a" stop-opacity="0.95" />
      <stop offset="100%" stop-color="#020617" stop-opacity="0.98" />
    </linearGradient>
    <linearGradient id="shine-${model.slug}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28" />
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.06" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.18" />
    </linearGradient>
    <radialGradient id="shadow-${model.slug}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.85" />
      <stop offset="70%" stop-color="#000000" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="520" height="300" rx="18" fill="url(#bg-${model.slug})" />
  <rect width="520" height="300" rx="18" fill="url(#spot-${model.slug})" />

  <!-- Subtle Studio Floor & Ground Reflection -->
  <line x1="32" y1="242" x2="488" y2="242" stroke="#334155" stroke-width="1" stroke-opacity="0.5" />
  <ellipse cx="260" cy="242" rx="205" ry="18" fill="url(#shadow-${model.slug})" />

  <!-- Top Badges -->
  <rect x="22" y="20" width="84" height="24" rx="12" fill="${style.paintMid}" fill-opacity="0.28" stroke="${style.accent}" stroke-opacity="0.55" />
  <text x="64" y="36" text-anchor="middle" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" font-weight="700" letter-spacing="0.7">${segmentText}</text>
  ${style.isEv ? `<rect x="114" y="20" width="48" height="24" rx="12" fill="#0ea5e9" fill-opacity="0.22" stroke="#38bdf8" stroke-opacity="0.6" /><text x="138" y="36" text-anchor="middle" fill="#bae6fd" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="700">EV</text>` : ""}
  <text x="496" y="36" text-anchor="end" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="600">${bodyStyleText}</text>

  <!-- Roof Rails if SUV/MPV -->
  ${g.roofRails ? `<path d="${g.roofRails}" stroke="#cbd5e1" stroke-opacity="0.55" stroke-width="2.5" stroke-linecap="round" />` : ""}

  <!-- Main Sculpted Body -->
  <path d="${g.lowerBody}" fill="url(#paint-${model.slug})" stroke="#f8fafc" stroke-opacity="0.22" stroke-width="1.2" stroke-linejoin="round" />
  <path d="${g.upperHighlight}" fill="url(#shine-${model.slug})" />
  <path d="${g.creaseLine}" fill="none" stroke="#ffffff" stroke-opacity="0.26" stroke-width="1.5" stroke-linecap="round" />

  <!-- Lower Cladding & Wheel Arches -->
  <path d="${g.cladding}" fill="#090d16" fill-opacity="0.78" />

  <!-- Glasshouse & Pillars -->
  <path d="${g.glassHouse}" fill="url(#glass-${model.slug})" stroke="#cbd5e1" stroke-opacity="0.32" stroke-width="1.2" />
  <path d="${g.pillarA}" fill="#090d16" />
  <path d="${g.pillarB}" fill="#090d16" />

  <!-- Side Mirror & Door Handles -->
  <rect x="180" y="146" width="16" height="9" rx="4" fill="#0f172a" stroke="${style.accent}" stroke-opacity="0.5" stroke-width="1" />
  <rect x="232" y="160" width="14" height="3.2" rx="1.6" fill="#e2e8f0" fill-opacity="0.75" />
  <rect x="312" y="159" width="14" height="3.2" rx="1.6" fill="#e2e8f0" fill-opacity="0.75" />

  <!-- LED Headlamp & Taillamp -->
  <path d="${g.headlamp}" fill="#f8fafc" fill-opacity="0.92" />
  <path d="${g.headlamp}" fill="none" stroke="${style.accent}" stroke-width="1.5" />
  <path d="${g.taillamp}" fill="#ef4444" fill-opacity="0.92" />

  <!-- Alloy Wheels -->
  ${renderAlloyWheel(g.frontWheel[0], g.frontWheel[1], g.frontWheel[2], style.rimAccent)}
  ${renderAlloyWheel(g.rearWheel[0], g.rearWheel[1], g.rearWheel[2], style.rimAccent)}

  <!-- Model Title -->
  <text x="24" y="278" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="19" font-weight="700" letter-spacing="-0.2">${titleText}</text>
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
  console.log(`Generated ${MODELS_SEED.length} upgraded studio car SVG assets in ${OUTPUT_DIR}`);
}

main();
