export interface CaptchaVerificationResult {
  ok: boolean;
  configured: boolean;
  error?: string;
}

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const CLOUDFLARE_PUBLIC_TEST_SECRET = "1x0000000000000000000000000000000AA";

/**
 * Verifies a Cloudflare Turnstile response token server-side.
 * Fails closed when TURNSTILE_SECRET_KEY is missing in non-test environments.
 */
export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string
): Promise<CaptchaVerificationResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();

  if (!secret) {
    return {
      ok: false,
      configured: false,
      error: "CAPTCHA verification is not configured on this server.",
    };
  }

  // Only allow local synthetic test pass when explicitly enabled with Cloudflare's public dummy secret
  // and never on a Vercel production deployment.
  if (
    process.env.VERCEL_ENV !== "production" &&
    secret === CLOUDFLARE_PUBLIC_TEST_SECRET &&
    process.env.TURNSTILE_OFFLINE_TEST_MODE === "1"
  ) {
    return token.length >= 4
      ? { ok: true, configured: true }
      : { ok: false, configured: true, error: "Invalid test CAPTCHA token." };
  }

  try {
    const body = new URLSearchParams();
    body.set("secret", secret);
    body.set("response", token);
    if (remoteIp && remoteIp !== "anonymous-local") {
      body.set("remoteip", remoteIp);
    }

    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return {
        ok: false,
        configured: true,
        error: "Unable to verify CAPTCHA right now. Please try again.",
      };
    }

    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return {
        ok: false,
        configured: true,
        error: "CAPTCHA check failed. Please complete the challenge again.",
      };
    }

    return { ok: true, configured: true };
  } catch {
    return {
      ok: false,
      configured: true,
      error: "CAPTCHA verification timed out. Please try again.",
    };
  }
}
