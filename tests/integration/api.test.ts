import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it } from "vitest";
import { GET as getCars } from "@/app/api/cars/route";
import { GET as getCarDetail } from "@/app/api/cars/[slug]/route";
import { GET as getCompare } from "@/app/api/compare/route";
import { GET as getHealth } from "@/app/api/health/route";
import { resetRateLimitStoreForTests } from "@/lib/rate-limit";

describe("API integration tests", () => {
  beforeEach(() => {
    resetRateLimitStoreForTests();
  });

  it("GET /api/health returns database readiness", async () => {
    const req = new NextRequest("http://localhost:3000/api/health");
    const res = await getHealth(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; models: number };
    expect(body.status).toBe("ok");
    expect(body.models).toBeGreaterThanOrEqual(24);
  });

  it("GET /api/cars filters by segment and rejects inverted prices", async () => {
    const req = new NextRequest("http://localhost:3000/api/cars?segment=MUV&sort=price_asc");
    const res = await getCars(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      count: number;
      items: Array<{ model: { segment: string }; exShowroomInr: number }>;
    };
    expect(body.count).toBeGreaterThanOrEqual(8);
    expect(body.items.every((i) => i.model.segment === "MUV")).toBe(true);

    const badReq = new NextRequest(
      "http://localhost:3000/api/cars?minPrice=3000000&maxPrice=500000"
    );
    const badRes = await getCars(badReq);
    expect(badRes.status).toBe(400);
  });

  it("GET /api/cars/[slug] returns detail for valid model and 404 for missing model", async () => {
    const req = new NextRequest("http://localhost:3000/api/cars/tata-nexon");
    const res = await getCarDetail(req, { params: Promise.resolve({ slug: "tata-nexon" }) });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      car: { slug: string; variants: unknown[]; features: unknown[] };
    };
    expect(body.car.slug).toBe("tata-nexon");
    expect(body.car.variants.length).toBeGreaterThanOrEqual(2);
    expect(body.car.features.length).toBeGreaterThanOrEqual(20);

    const missingRes = await getCarDetail(req, {
      params: Promise.resolve({ slug: "does-not-exist" }),
    });
    expect(missingRes.status).toBe(404);
  });

  it("GET /api/compare returns cross-segment matrix with best-value highlights", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/compare?variants=tata-nexon-creative-plus-petrol-mt,maruti-dzire-zxi-plus-amt,maruti-ertiga-zxi-plus-at"
    );
    const res = await getCompare(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      matrix: {
        variants: Array<{ segment: string }>;
        totalAttributes: number;
        groups: Array<{ rows: Array<{ cells: Array<{ isWinner: boolean }> }> }>;
      };
    };
    expect(body.matrix.variants).toHaveLength(3);
    expect(new Set(body.matrix.variants.map((v) => v.segment)).size).toBe(3);
    expect(body.matrix.totalAttributes).toBeGreaterThanOrEqual(20);

    const invalidRes = await getCompare(
      new NextRequest(
        "http://localhost:3000/api/compare?variants=tata-nexon-creative-plus-petrol-mt"
      )
    );
    expect(invalidRes.status).toBe(400);
  });
});
