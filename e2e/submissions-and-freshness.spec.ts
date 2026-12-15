import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";

const E2E_BRAND = "E2E Motors";
const E2E_BRAND_SLUG = "e2e-motors";
const E2E_MODEL = "E2E Nebula";
const E2E_ADMIN_USER = process.env.ADMIN_USERNAME ?? "admin";
const E2E_ADMIN_PASS = process.env.E2E_ADMIN_PASSWORD ?? "E2E-Local-Admin-Test!2026";
const CAPTURE_DIR = process.env.E2E_CAPTURE_DIR ?? "";

test.describe("User submission, admin moderation & freshness E2E", () => {
  const cleanupTestData = async () => {
    const prisma = new PrismaClient();
    try {
      await prisma.carSubmission.deleteMany({
        where: { brandName: E2E_BRAND },
      });
      await prisma.brand.deleteMany({
        where: { slug: E2E_BRAND_SLUG },
      });
    } finally {
      await prisma.$disconnect();
    }
  };

  test.beforeAll(cleanupTestData);
  test.afterAll(cleanupTestData);

  test("missing search -> /submit (PENDING invisible) -> admin approve -> searchable & comparable", async ({
    page,
    browser,
  }) => {
    // 1. Missing car search -> "Can't find your car? Add it"
    await page.goto("/browse");
    await expect(page.getByTestId("footer-last-updated")).toContainText("Data last updated:");

    const searchInput = page.getByLabel(/Search cars by brand/i);
    await searchInput.fill(E2E_MODEL);
    await expect(page.getByText("No cars match your current filters")).toBeVisible({
      timeout: 15_000,
    });

    if (CAPTURE_DIR) {
      await page.screenshot({
        path: path.join(CAPTURE_DIR, "verify-empty-search-add-cta-desktop.png"),
        fullPage: false,
      });
    }

    await page.getByTestId("missing-car-add-link").click();
    await expect(page).toHaveURL(/\/submit/);
    await expect(page.getByLabel(/Model Name/i)).toHaveValue(E2E_MODEL);

    if (CAPTURE_DIR) {
      await page.screenshot({
        path: path.join(CAPTURE_DIR, "verify-submit-form-desktop.png"),
        fullPage: true,
      });
    }

    // 2. Fill and submit car form
    await page.getByLabel(/^Brand \*/i).selectOption("OTHER");
    await page.getByLabel(/Custom Brand Name/i).fill(E2E_BRAND);
    await page.getByLabel(/Variant Name/i).fill("Top Range EV");
    await page.getByLabel(/^Segment \*/i).selectOption("SUV");
    await page.getByLabel(/^Fuel Type \*/i).selectOption("EV");
    await page.getByLabel(/^Transmission \*/i).selectOption("EV_SINGLE");
    await page.getByLabel(/Ex-Showroom Price/i).fill("1850000");
    await page.getByLabel(/Official Source URL/i).fill("https://example.com/e2e-nebula-brochure");
    await page.getByLabel(/Max Power/i).fill("201");
    await page.getByLabel(/Claimed Mileage \/ EV Range/i).fill("440");

    await page.getByTestId("submit-car-button").click();
    await expect(page.getByTestId("submission-success")).toContainText(
      "Thanks! We'll review it and add it once verified."
    );

    // 3. Confirm PENDING entry does NOT appear publicly in catalog
    await page.goto(`/browse?q=${encodeURIComponent(E2E_MODEL)}`);
    await expect(page.getByText("No cars match your current filters")).toBeVisible({
      timeout: 15_000,
    });

    // 4. Sign in to /admin/submissions and approve
    await page.goto("/admin/submissions");
    await expect(page.getByTestId("admin-login-form")).toBeVisible();
    await page.getByLabel(/Username/i).fill(E2E_ADMIN_USER);
    await page.getByLabel(/Password/i).fill(E2E_ADMIN_PASS);
    await page.getByTestId("admin-login-submit").click();

    await expect(page.getByRole("heading", { name: "Submission Moderation Queue" })).toBeVisible();
    const cardHeading = page.getByRole("heading", {
      name: `${E2E_BRAND} ${E2E_MODEL} — Top Range EV`,
    });
    await expect(cardHeading).toBeVisible();

    const sourceAnchor = page.getByRole("link", { name: /Open Source Link/i }).first();
    await expect(sourceAnchor).toHaveAttribute("rel", /nofollow/);

    if (CAPTURE_DIR) {
      await page.screenshot({
        path: path.join(CAPTURE_DIR, "verify-admin-moderation-desktop.png"),
        fullPage: true,
      });
    }

    await page.locator('[data-testid^="approve-btn-"]').first().click();
    await expect(page.getByTestId("admin-action-success")).toContainText("approved and published");

    // 5. Approved car now appears on detail page with verification badges, search, and compare
    await page.goto(`/cars/${E2E_BRAND_SLUG}-e2e-nebula`);
    await expect(page.getByRole("heading", { name: `${E2E_BRAND} ${E2E_MODEL}` })).toBeVisible();
    await expect(page.getByTestId("car-last-verified-badge")).toContainText("Last verified:");
    await expect(page.getByTestId("community-verified-badge")).toContainText(
      "community-submitted, verified by admin"
    );

    if (CAPTURE_DIR) {
      await page.screenshot({
        path: path.join(CAPTURE_DIR, "verify-approved-car-detail-desktop.png"),
        fullPage: false,
      });
    }

    // 6. Search in /browse and compare against Tata Nexon
    await page.goto(`/browse?q=${encodeURIComponent(E2E_MODEL)}`);
    await expect(page.getByTestId("results-count")).toContainText("1");
    const compareToggle = page.locator('[data-testid^="compare-toggle-"]').first();
    const toggleTestId = await compareToggle.getAttribute("data-testid");
    const approvedVariantSlug = (toggleTestId ?? "").replace("compare-toggle-", "");
    await compareToggle.click();

    await page.goto(
      `/compare?variants=${encodeURIComponent(approvedVariantSlug)},tata-nexon-creative-plus-petrol-mt`
    );
    await expect(page.getByRole("heading", { name: "Comparing 2 Cars" })).toBeVisible();
    await expect(page.getByTestId(`compare-col-${approvedVariantSlug}`)).toContainText(
      "Community verified"
    );

    if (CAPTURE_DIR) {
      const mobileContext = await browser.newContext({
        viewport: { width: 390, height: 844 },
      });
      const mobilePage = await mobileContext.newPage();
      await mobilePage.goto("/submit");
      await mobilePage.screenshot({
        path: path.join(CAPTURE_DIR, "verify-submit-form-mobile.png"),
        fullPage: false,
      });
      await mobilePage.goto(
        `/compare?variants=${encodeURIComponent(approvedVariantSlug)},tata-nexon-creative-plus-petrol-mt`
      );
      await expect(mobilePage.getByRole("heading", { name: "Comparing 2 Cars" })).toBeVisible();
      await mobilePage.screenshot({
        path: path.join(CAPTURE_DIR, "verify-approved-compare-mobile.png"),
        fullPage: false,
      });
      await mobileContext.close();
    }
  });
});
