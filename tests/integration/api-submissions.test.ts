import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { GET as getCars } from "@/app/api/cars/route";
import { GET as getCompare } from "@/app/api/compare/route";
import { POST as adminLogin } from "@/app/api/admin/login/route";
import { GET as listAdminSubmissions } from "@/app/api/admin/submissions/route";
import { POST as reviewSubmission } from "@/app/api/admin/submissions/[id]/review/route";
import { POST as submitCar } from "@/app/api/submissions/route";
import { ADMIN_SESSION_COOKIE_NAME, resetAdminLoginRateLimitForTests } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { resetRateLimitStoreForTests } from "@/lib/rate-limit";

const TEST_BRAND_SLUG = "itest-motors";
const createdSubmissionIds: string[] = [];

describe("Submission & Admin Moderation API integration", () => {
  const prevEnv = {
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    TURNSTILE_OFFLINE_TEST_MODE: process.env.TURNSTILE_OFFLINE_TEST_MODE,
    ADMIN_USERNAME: process.env.ADMIN_USERNAME,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
    IP_HASH_SECRET: process.env.IP_HASH_SECRET,
  };

  beforeEach(() => {
    resetRateLimitStoreForTests();
    resetAdminLoginRateLimitForTests();
    process.env.TURNSTILE_SECRET_KEY = "1x0000000000000000000000000000000AA";
    process.env.TURNSTILE_OFFLINE_TEST_MODE = "1";
    process.env.ADMIN_USERNAME = "itest-admin";
    delete process.env.ADMIN_PASSWORD_HASH;
    process.env.ADMIN_PASSWORD = "Itest-Strong-Password!99";
    process.env.ADMIN_SESSION_SECRET = "itest-session-secret-minimum-32-chars!!";
    process.env.IP_HASH_SECRET = "itest-ip-hash-secret-minimum-32-chars!";
  });

  afterAll(async () => {
    // Restore environment & purge test records cleanly
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }

    if (createdSubmissionIds.length > 0) {
      await prisma.carSubmission.deleteMany({
        where: { id: { in: createdSubmissionIds } },
      });
    }
    await prisma.brand.deleteMany({ where: { slug: TEST_BRAND_SLUG } });
  });

  function makeSubmissionRequest(body: Record<string, unknown>, ip = "203.0.113.10") {
    return new NextRequest("http://localhost:3000/api/submissions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
        "x-forwarded-for": ip,
      },
      body: JSON.stringify(body),
    });
  }

  it("rejects invalid payloads (400), honeypot spam (400), missing captcha secret (503), and excessive requests (429)", async () => {
    const invalidRes = await submitCar(
      makeSubmissionRequest({
        brandName: "Itest Motors",
        modelName: "Alpha",
        variantName: "Base",
        segment: "SUV",
        fuelType: "PETROL",
        transmission: "MT",
        exShowroomInr: -50000,
        sourceUrl: "http://insecure.local",
        captchaToken: "test-token",
      })
    );
    expect(invalidRes.status).toBe(400);

    const honeypotRes = await submitCar(
      makeSubmissionRequest({
        brandName: "Itest Motors",
        modelName: "Alpha",
        variantName: "Base",
        segment: "SUV",
        fuelType: "PETROL",
        transmission: "MT",
        exShowroomInr: 1200000,
        sourceUrl: "https://example.com/alpha",
        website: "https://spam-bot.invalid",
        captchaToken: "test-token",
      })
    );
    expect(honeypotRes.status).toBe(400);

    delete process.env.TURNSTILE_SECRET_KEY;
    const unconfiguredRes = await submitCar(
      makeSubmissionRequest({
        brandName: "Itest Motors",
        modelName: "Alpha",
        variantName: "Base",
        segment: "SUV",
        fuelType: "PETROL",
        transmission: "MT",
        exShowroomInr: 1200000,
        sourceUrl: "https://example.com/alpha",
        captchaToken: "test-token",
      })
    );
    expect(unconfiguredRes.status).toBe(503);

    process.env.TURNSTILE_SECRET_KEY = "1x0000000000000000000000000000000AA";
    const maxReq = Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? "90");
    let got429 = false;
    for (let i = 0; i <= maxReq + 2; i++) {
      const r = await submitCar(
        makeSubmissionRequest(
          {
            brandName: "Itest Motors",
            modelName: "Burst",
            variantName: `Trim ${i}`,
            segment: "SUV",
            fuelType: "PETROL",
            transmission: "MT",
            exShowroomInr: 100000, // wait: use invalid so DB stays clean while rate limiter counts
            sourceUrl: "http://bad",
            captchaToken: "t",
          },
          "198.51.100.77"
        )
      );
      if (r.status === 429) {
        got429 = true;
        break;
      }
    }
    expect(got429).toBe(true);
  });

  it("blocks unauthenticated admin routes (401) and supports submit -> invisible PENDING -> approve -> public & comparable", async () => {
    // 1. Unauthorized admin access blocked
    const unauthList = await listAdminSubmissions(
      new NextRequest("http://localhost:3000/api/admin/submissions")
    );
    expect(unauthList.status).toBe(401);

    const unauthReview = await reviewSubmission(
      new NextRequest("http://localhost:3000/api/admin/submissions/fake/review", {
        method: "POST",
        headers: { origin: "http://localhost:3000", host: "localhost:3000" },
        body: JSON.stringify({ action: "APPROVE" }),
      }),
      { params: Promise.resolve({ id: "fake" }) }
    );
    expect(unauthReview.status).toBe(401);

    // 2. Submit new missing car (lands PENDING)
    const submitRes = await submitCar(
      makeSubmissionRequest({
        brandName: "Itest Motors",
        modelName: "Voyager",
        variantName: "ZX Turbo AT",
        segment: "SUV",
        fuelType: "PETROL",
        transmission: "AT",
        exShowroomInr: 1450000,
        sourceUrl: "https://www.itestmotors.example/voyager",
        features: {
          power_bhp: 160,
          mileage_or_range: 17.5,
          ncap_rating: 5,
          airbags_count: 6,
        },
        website: "",
        captchaToken: "offline-test-token",
      })
    );
    expect(submitRes.status).toBe(201);
    const submitBody = (await submitRes.json()) as {
      message: string;
      submission: { id: string; status: string };
    };
    expect(submitBody.message).toBe("Thanks! We'll review it and add it once verified.");
    expect(submitBody.submission.status).toBe("PENDING");
    createdSubmissionIds.push(submitBody.submission.id);

    // 3. Duplicate pending submission blocked (409)
    const dupPendingRes = await submitCar(
      makeSubmissionRequest({
        brandName: "Itest Motors",
        modelName: "Voyager",
        variantName: "ZX Turbo AT",
        segment: "SUV",
        fuelType: "PETROL",
        transmission: "AT",
        exShowroomInr: 1450000,
        sourceUrl: "https://www.itestmotors.example/voyager",
        captchaToken: "offline-test-token",
      })
    );
    expect(dupPendingRes.status).toBe(409);

    // 4. Must remain invisible publicly while PENDING
    const pendingSearchRes = await getCars(
      new NextRequest("http://localhost:3000/api/cars?q=Voyager")
    );
    const pendingSearchBody = (await pendingSearchRes.json()) as { count: number };
    expect(pendingSearchBody.count).toBe(0);

    // 5. Log in as admin
    const loginRes = await adminLogin(
      new NextRequest("http://localhost:3000/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({
          username: "itest-admin",
          password: "Itest-Strong-Password!99",
        }),
      })
    );
    expect(loginRes.status).toBe(200);
    const sessionCookie = loginRes.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
    expect(sessionCookie).toBeTruthy();

    // 6. Approve submission with cookie session
    const approveRes = await reviewSubmission(
      new NextRequest(
        `http://localhost:3000/api/admin/submissions/${submitBody.submission.id}/review`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "http://localhost:3000",
            host: "localhost:3000",
            cookie: `${ADMIN_SESSION_COOKIE_NAME}=${sessionCookie}`,
          },
          body: JSON.stringify({ action: "APPROVE" }),
        }
      ),
      { params: Promise.resolve({ id: submitBody.submission.id }) }
    );
    expect(approveRes.status).toBe(200);
    const approveBody = (await approveRes.json()) as {
      result: { createdVariantSlug: string; createdModelSlug: string };
    };
    expect(approveBody.result.createdVariantSlug).toBeTruthy();

    // 7. Approved car now appears in search & works in /api/compare
    const liveSearchRes = await getCars(
      new NextRequest("http://localhost:3000/api/cars?q=Voyager")
    );
    const liveSearchBody = (await liveSearchRes.json()) as {
      count: number;
      items: Array<{ variantSlug: string }>;
    };
    expect(liveSearchBody.count).toBe(1);

    const compareRes = await getCompare(
      new NextRequest(
        `http://localhost:3000/api/compare?variants=${approveBody.result.createdVariantSlug},tata-nexon-creative-plus-petrol-mt`
      )
    );
    expect(compareRes.status).toBe(200);

    // 8. Also test REJECT flow cleanly on a second submission
    const secondSubmitRes = await submitCar(
      makeSubmissionRequest({
        brandName: "Itest Motors",
        modelName: "RejectCar",
        variantName: "Base",
        segment: "SEDAN",
        fuelType: "PETROL",
        transmission: "MT",
        exShowroomInr: 950000,
        sourceUrl: "https://www.itestmotors.example/rejectcar",
        captchaToken: "offline-test-token",
      })
    );
    expect(secondSubmitRes.status).toBe(201);
    const secondBody = (await secondSubmitRes.json()) as { submission: { id: string } };
    createdSubmissionIds.push(secondBody.submission.id);

    const rejectRes = await reviewSubmission(
      new NextRequest(
        `http://localhost:3000/api/admin/submissions/${secondBody.submission.id}/review`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "http://localhost:3000",
            host: "localhost:3000",
            cookie: `${ADMIN_SESSION_COOKIE_NAME}=${sessionCookie}`,
          },
          body: JSON.stringify({
            action: "REJECT",
            reviewNotes: "Unverified unofficial source link",
          }),
        }
      ),
      { params: Promise.resolve({ id: secondBody.submission.id }) }
    );
    expect(rejectRes.status).toBe(200);

    const rejectedSearchRes = await getCars(
      new NextRequest("http://localhost:3000/api/cars?q=RejectCar")
    );
    const rejectedSearchBody = (await rejectedSearchRes.json()) as { count: number };
    expect(rejectedSearchBody.count).toBe(0);
  });
});
