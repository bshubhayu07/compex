const BLOCKED_HOSTNAMES = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]"]);

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d+$/.test(p))) {
    return false;
  }
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => n < 0 || n > 255)) return false;

  const [a, b] = nums;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 0) return true;
  return false;
}

/**
 * Validates external manufacturer source URLs to prevent SSRF / javascript: / private network links.
 */
export function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || BLOCKED_HOSTNAMES.has(host)) return false;
    if (host.endsWith(".local") || host.endsWith(".internal")) return false;
    if (isPrivateIpv4(host)) return false;
    return host.includes(".");
  } catch {
    return false;
  }
}

/**
 * Validates that stored image paths stay strictly under /images/cars/ without path traversal.
 */
export function isSafeLocalCarImagePath(imageUrl: string): boolean {
  if (!imageUrl.startsWith("/images/cars/")) return false;
  if (imageUrl.includes("..") || imageUrl.includes("\\")) return false;
  return /^\/images\/cars\/[a-z0-9-]+\.(svg|png|webp|jpg)$/.test(imageUrl);
}
