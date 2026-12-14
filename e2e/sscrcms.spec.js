const { test, expect } = require('@playwright/test');

async function signIn(page, identifier, password = 'DevPass123!') {
  await page.goto('/login');
  await page.getByLabel(/Email or Phone Number/i).fill(identifier);
  await page.getByLabel(/Password/i).fill(password);
  await page.getByRole('button', { name: /Sign In/i }).click();
}

async function signOut(page) {
  await page.getByRole('button', { name: /Sign Out/i }).click();
  await page.waitForURL('**/login');
}

test.describe('SSCRCMS End-to-End Multi-Role Verification', () => {
  test('complete citizen -> Kebele -> officer -> Kebele resolution -> feedback -> public tracking lifecycle', async ({
    page,
  }) => {
    // 1. Mobile viewport responsiveness check on Public Home
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(
      page.getByText(/Non-Emergency Platform/i)
    ).toBeVisible();
    await expect(
      page.getByText(/API Online \(DB: connected\)/i)
    ).toBeVisible();

    // 2. Desktop viewport for full multi-role workflow
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page, 'citizen.k01@sscrcms.local');
    await page.waitForURL('**/citizen/dashboard');
    await expect(page.getByRole('heading', { name: /Welcome/i })).toBeVisible();

    // Submit a new complaint via Citizen Report Problem page
    await page.getByRole('link', { name: /Report a Problem/i }).first().click();
    await page.waitForURL('**/citizen/report');

    const uniqueTitle = `E2E Broken Culvert ${Date.now()}`;
    await page.getByLabel(/Complaint Title/i).fill(uniqueTitle);
    await page
      .getByLabel(/Detailed Description/i)
      .fill('Drainage culvert cover broke near Kebele 01 market sidewalk.');
    await page
      .getByLabel(/Neighborhood \/ Written Address/i)
      .fill('Kebele 01, Market Entrance');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Submit Complaint/i }).click();

    await expect(
      page.getByRole('heading', { name: /Complaint Submitted Successfully/i })
    ).toBeVisible();
    const refLocator = page.locator('p.font-mono');
    const complaintRef = (await refLocator.textContent()).trim();
    expect(complaintRef).toMatch(/^SHS-\d{4}-[A-Z0-9]{6}$/);

    await signOut(page);

    // 3. Kebele 01 Admin reviews, accepts, and assigns to Officer
    await signIn(page, 'kebele01.admin@sscrcms.local');
    await page.waitForURL('**/kebele/dashboard');
    await page.getByRole('link', { name: /Incoming Queue/i }).click();
    await page.waitForURL('**/kebele/complaints');

    const row = page.locator('tr', { hasText: complaintRef });
    await expect(row).toBeVisible();
    await row.getByRole('link', { name: /Review/i }).click();

    await page.getByLabel(/Review Decision/i).selectOption('accept');
    await page.getByRole('button', { name: /Submit Review Decision/i }).click();
    await expect(page.getByText(/Review decision saved/i)).toBeVisible();

    await page
      .getByLabel(/Department Officer/i)
      .selectOption({ index: 1 });
    await page
      .getByLabel(/Assignment Instructions/i)
      .fill('Inspect and repair drainage cover.');
    await page.getByRole('button', { name: /Save Assignment/i }).click();
    await expect(page.getByText(/Assignment updated/i)).toBeVisible();

    await signOut(page);

    // 4. Department Officer marks In Progress and submits resolution recommendation
    await signIn(page, 'officer.roads@sscrcms.local');
    await page.waitForURL('**/officer/dashboard');
    await page.getByRole('link', { name: /Assigned Cases/i }).click();
    await page.waitForURL('**/officer/cases');

    const officerRow = page.locator('tr', { hasText: complaintRef });
    await expect(officerRow).toBeVisible();
    await officerRow.getByRole('link', { name: /Work Case/i }).click();

    await page.getByLabel(/^Action$/i).selectOption('start');
    await page.getByLabel(/Notes \/ Resolution Summary/i).fill('Crew arrived on site.');
    await page.getByRole('button', { name: /Submit Officer Update/i }).click();
    await expect(page.getByText(/Case update and evidence recorded/i)).toBeVisible();

    await page.getByLabel(/^Action$/i).selectOption('recommend');
    await page
      .getByLabel(/Notes \/ Resolution Summary/i)
      .fill('Installed new steel culvert grating and cleared debris.');
    await page.getByRole('button', { name: /Submit Officer Update/i }).click();
    await expect(page.getByText(/Case update and evidence recorded/i)).toBeVisible();

    await signOut(page);

    // 5. Kebele Admin marks complaint Resolved
    await signIn(page, 'kebele01.admin@sscrcms.local');
    await page.waitForURL('**/kebele/dashboard');
    await page.getByRole('link', { name: /Incoming Queue/i }).click();
    await page.locator('tr', { hasText: complaintRef }).getByRole('link', { name: /Review/i }).click();

    await page.getByLabel(/Target Status/i).selectOption('resolved');
    await page
      .getByLabel(/Note \/ Resolution Summary/i)
      .fill('Verified officer work and confirmed street drainage is safe.');
    await page.getByRole('button', { name: /Save Update/i }).click();
    await expect(page.getByText(/Status update recorded/i)).toBeVisible();

    await signOut(page);

    // 6. Citizen verifies notification, submits feedback, and checks public tracking
    await signIn(page, 'citizen.k01@sscrcms.local');
    await page.waitForURL('**/citizen/dashboard');
    await page.getByRole('link', { name: /My Complaints/i }).click();
    await page.locator('tr', { hasText: complaintRef }).getByRole('link', { name: /View/i }).click();

    await expect(page.getByText(/Verified officer work/i).first()).toBeVisible();
    await page.getByRole('button', { name: /Submit Feedback/i }).click();
    await expect(
      page.getByRole('heading', { name: /Submitted Feedback/i })
    ).toBeVisible();

    await signOut(page);

    // Public non-personal reference lookup
    await page.goto('/track');
    await page.getByLabel(/Complaint Reference Number/i).fill(complaintRef);
    await page.getByRole('button', { name: /Check Status/i }).click();
    await expect(page.getByText(complaintRef)).toBeVisible();
    await expect(page.getByText(/Resolved/i).first()).toBeVisible();
  });

  test('verifies City Administration and System Administration portals in browser', async ({
    page,
  }) => {
    await signIn(page, 'city.admin@sscrcms.local');
    await page.waitForURL('**/city/dashboard');
    await expect(
      page.getByRole('heading', { name: /Shashemene City Administration Dashboard/i })
    ).toBeVisible();
    await expect(page.getByText('Kebele 01').first()).toBeVisible();
    await signOut(page);

    await signIn(page, 'system.admin@sscrcms.local');
    await page.waitForURL('**/system/dashboard');
    await expect(
      page.getByRole('heading', { name: /System Administration & Operations/i })
    ).toBeVisible();
    await expect(page.getByText(/Least-Privilege Access Policy/i)).toBeVisible();
    await expect(page.getByText(/connected/i).first()).toBeVisible();
  });
});
