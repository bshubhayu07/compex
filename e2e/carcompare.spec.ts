import { expect, test } from "@playwright/test";

test.describe("CarCompare India E2E Flows", () => {
  test("filters by segment, selects 2 to 4 cars, compares side by side, and loads shareable link freshly", async ({
    page,
    browser,
  }) => {
    await page.goto("/browse");

    // 1. Verify initial catalog and disclaimer
    await expect(
      page.getByText("Prices and specs are indicative; verify with the dealer.")
    ).toBeVisible();
    await expect(page.getByTestId("results-count")).toContainText("36");

    // 2. Filter by SUV segment and select 2 cars
    await page.getByTestId("segment-tab-SUV").click();
    await expect(page.getByTestId("results-count")).toContainText("16");
    await page.getByTestId("compare-toggle-tata-nexon-creative-plus-petrol-mt").click();
    await page.getByTestId("compare-toggle-maruti-brezza-zxi-plus-at").click();

    // 3. Cross-segment selection: filter by SEDAN and add 3rd car
    await page.getByTestId("segment-tab-SEDAN").click();
    await expect(page.getByTestId("results-count")).toContainText("10");
    await page.getByTestId("compare-toggle-maruti-dzire-zxi-plus-amt").click();

    // 4. Filter by MUV and add 4th car
    await page.getByTestId("segment-tab-MUV").click();
    await expect(page.getByTestId("results-count")).toContainText("10");
    await page.getByTestId("compare-toggle-maruti-ertiga-zxi-plus-at").click();

    // 5. Open comparison page from persistent Compare Tray
    const trayLink = page.getByTestId("tray-compare-link");
    await expect(trayLink).toContainText("Compare (4)");
    await trayLink.click();

    await expect(page).toHaveURL(/\/compare\?variants=/);
    await expect(page.getByRole("heading", { name: "Comparing 4 Cars" })).toBeVisible();
    await expect(page.getByText("Cross-Segment")).toBeVisible();

    // Verify best-value highlighting exists on price and power rows
    const priceRow = page.getByTestId("compare-row-ex_showroom_inr");
    await expect(priceRow.locator('[data-winner="true"]')).toHaveCount(1);

    const shareUrl = page.url();

    // 6. Open the exact shareable link in a completely fresh browser context
    const freshContext = await browser.newContext();
    const freshPage = await freshContext.newPage();
    await freshPage.goto(shareUrl);

    await expect(freshPage.getByRole("heading", { name: "Comparing 4 Cars" })).toBeVisible();
    await expect(
      freshPage.getByTestId("compare-col-tata-nexon-creative-plus-petrol-mt")
    ).toBeVisible();
    await expect(freshPage.getByTestId("compare-col-maruti-dzire-zxi-plus-amt")).toBeVisible();
    await freshContext.close();
  });

  test("opens car detail page, switches variants, and displays source and disclaimer", async ({
    page,
  }) => {
    await page.goto("/cars/tata-nexon");
    await expect(page.getByRole("heading", { name: "Tata Nexon" })).toBeVisible();
    await expect(page.getByText("Official Tata Page")).toBeVisible();
    await expect(
      page.getByText("Prices and specs are indicative; verify with the dealer.")
    ).toBeVisible();

    // Switch to EV variant and verify "Not available" appears for ICE displacement
    await page.getByRole("button", { name: /Empowered\+ 45 kWh EV/i }).click();
    await expect(page.getByText("489 km (ARAI)")).toBeVisible();
    await expect(page.getByText("Not available").first()).toBeVisible();
  });
});
