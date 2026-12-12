import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, rateLimitHeaders, resetRateLimitStoreForTests } from "@/lib/rate-limit";
import { isSafeExternalHttpsUrl, isSafeLocalCarImagePath } from "@/lib/url-security";
import { carQuerySchema, compareQuerySchema } from "@/lib/validation";

describe("security & input validation", () => {
  beforeEach(() => {
    resetRateLimitStoreForTests();
  });

  it("rejects SSRF / private / non-https URLs and unsafe local image paths", () => {
    expect(isSafeExternalHttpsUrl("https://www.marutisuzuki.com/brezza")).toBe(true);
    expect(isSafeExternalHttpsUrl("http://www.marutisuzuki.com/brezza")).toBe(false);
    expect(isSafeExternalHttpsUrl("https://127.0.0.1/admin")).toBe(false);
    expect(isSafeExternalHttpsUrl("https://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isSafeExternalHttpsUrl("javascript:alert(1)")).toBe(false);

    expect(isSafeLocalCarImagePath("/images/cars/tata-nexon.svg")).toBe(true);
    expect(isSafeLocalCarImagePath("/images/cars/../../etc/passwd")).toBe(false);
    expect(isSafeLocalCarImagePath("https://evil.com/car.png")).toBe(false);
  });

  it("validates car query and compare query schemas strictly", () => {
    const valid = carQuerySchema.safeParse({
      segment: "SUV",
      minPrice: "500000",
      maxPrice: "1500000",
      sort: "price_asc",
    });
    expect(valid.success).toBe(true);

    const invertedBudget = carQuerySchema.safeParse({
      minPrice: "2000000",
      maxPrice: "1000000",
    });
    expect(invertedBudget.success).toBe(false);

    const validCompare = compareQuerySchema.safeParse({
      variants: "tata-nexon-creative-plus-petrol-mt,maruti-brezza-zxi-plus-at",
    });
    expect(validCompare.success).toBe(true);

    const tooFew = compareQuerySchema.safeParse({ variants: "only-one" });
    expect(tooFew.success).toBe(false);

    const tooMany = compareQuerySchema.safeParse({
      variants: "car-1,car-2,car-3,car-4,car-5",
    });
    expect(tooMany.success).toBe(false);
  });

  it("enforces sliding-window rate limits", () => {
    process.env.RATE_LIMIT_MAX_REQUESTS = "3";
    process.env.RATE_LIMIT_WINDOW_MS = "60000";

    expect(checkRateLimit("1.2.3.4", 1000).allowed).toBe(true);
    expect(checkRateLimit("1.2.3.4", 1100).allowed).toBe(true);
    expect(checkRateLimit("1.2.3.4", 1200).allowed).toBe(true);
    const blocked = checkRateLimit("1.2.3.4", 1300);
    expect(blocked.allowed).toBe(false);
    expect(rateLimitHeaders(blocked)["Retry-After"]).toBeDefined();

    delete process.env.RATE_LIMIT_MAX_REQUESTS;
    delete process.env.RATE_LIMIT_WINDOW_MS;
  });
});
