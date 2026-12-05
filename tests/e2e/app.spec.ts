import fs from 'fs';
import path from 'path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const FIXTURES_DIR = path.resolve(__dirname, 'fixtures');
const XML_FIXTURE = path.join(FIXTURES_DIR, 'sms-backup.xml');
const CSV_FIXTURE = path.join(FIXTURES_DIR, 'bank-statement.csv');

test.describe('Autopay Tracker E2E Suite', () => {
  test('1. First visit -> Try sample data -> dashboard shows total, count, and price-hike alert', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Every auto-debit in one clear place'
    );
    await expect(page.getByText(/Nothing leaves your device/i).first()).toBeVisible();

    await page.locator('#btn-try-sample').click();
    await expect(page).toHaveURL(/\/dashboard\/?$/);

    await expect(page.getByTestId('kpi-active-count')).toHaveText('12');
    await expect(page.getByTestId('kpi-monthly-total')).toContainText('₹');
    await expect(page.getByTestId('price-hike-alerts')).toContainText('Spotify went from ₹119 to ₹139');
    await expect(page.getByTestId('this-week-digest')).toContainText('Netflix');
    await expect(page.getByText(/Sample data/i).first()).toBeVisible();
  });

  test('2. Paste flow: paste 5 real-looking messages -> expected subscriptions appear', async ({
    page,
  }) => {
    await page.goto('/import/');

    const fiveMessages = [
      'VM-HDFCBK: Rs.649.00 debited from HDFC Bank Credit Card XX4821 at NETFLIX.COM on 05-10-26 via Standing Instruction.',
      'VM-HDFCBK: Rs.649.00 debited from HDFC Bank Credit Card XX4821 at NETFLIX.COM on 05-11-26 via Standing Instruction.',
      'AX-ICICIB: ICICI Bank Acct XX7319 debited for Rs.139.00 on 14-10-26; UPI AutoPay to Spotify India.',
      'AX-ICICIB: ICICI Bank Acct XX7319 debited for Rs.139.00 on 14-11-26; UPI AutoPay to Spotify India.',
      'JD-SBIUPI: UPI AutoPay mandate approved for ZEE5 for Rs.299.00 monthly on 18-11-26.',
    ].join('\n\n');

    await page.locator('#paste-sms-input').fill(fiveMessages);
    await page.locator('#btn-parse-pasted').click();

    await expect(page.getByTestId('import-summary')).toContainText(
      'Read 5 messages → found 3 recurring payments'
    );

    await page.getByRole('button', { name: /Open dashboard/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/?$/);
    await expect(page.getByTestId('kpi-active-count')).toHaveText('3');
    await expect(page.getByText('Netflix').first()).toBeVisible();
    await expect(page.getByText('Spotify').first()).toBeVisible();
    await expect(page.getByText('ZEE5').first()).toBeVisible();
  });

  test('3. XML upload flow and CSV upload flow using fixture files', async ({ page }) => {
    await page.goto('/import/');

    // XML Upload
    await page.locator('#tab-xml').click();
    await page.locator('#xml-file-input').setInputFiles(XML_FIXTURE);
    await expect(page.getByTestId('import-summary')).toContainText(
      'Read 5 messages → found 2 recurring payments'
    );

    // CSV Upload
    await page.locator('#tab-csv').click();
    await page.locator('#csv-file-input').setInputFiles(CSV_FIXTURE);
    await expect(page.getByText(/Confirm CSV columns/i)).toBeVisible();
    await page.locator('#btn-confirm-csv').click();

    await expect(page.getByTestId('import-summary')).toContainText(
      'Read 5 messages → found 2 recurring payments'
    );
    await page.getByRole('button', { name: /Open dashboard/i }).click();
    await expect(page.getByText('Groww SIP').first()).toBeVisible();
    await expect(page.getByText('YouTube Premium').first()).toBeVisible();
  });

  test('4. Edit flow: rename, change category, mark as false positive -> totals update', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('#btn-try-sample').click();
    await expect(page).toHaveURL(/\/dashboard\/?$/);

    const initialTotal = await page.getByTestId('kpi-monthly-total').textContent();

    // Open Netflix detail page
    await page.getByRole('link', { name: /Netflix/i }).first().click();
    await expect(page).toHaveURL(/\/subscription\/\?id=netflix/);

    // Rename & change category
    await page.locator('#edit-sub-name').fill('Netflix 4K Plan');
    await page.locator('#edit-sub-category').selectOption('other');
    await page.locator('#btn-save-edit').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Netflix 4K Plan');

    // Mark as false positive ("Not a subscription")
    await page.locator('#btn-not-subscription').click();
    await expect(page).toHaveURL(/\/dashboard\/?$/);

    await expect(page.getByTestId('kpi-active-count')).toHaveText('11');
    const updatedTotal = await page.getByTestId('kpi-monthly-total').textContent();
    expect(updatedTotal).not.toBe(initialTotal);
  });

  test('5. Add a manual subscription', async ({ page }) => {
    await page.goto('/');
    await page.locator('#btn-try-sample').click();
    await expect(page.getByTestId('kpi-active-count')).toHaveText('12');

    await page.locator('#btn-add-manual').click();
    await page.locator('#manual-name').fill('Local Fitness Club');
    await page.locator('#manual-amount').fill('1500');
    await page.locator('#manual-category').selectOption('other');
    await page.locator('#btn-save-manual').click();

    await expect(page.getByTestId('kpi-active-count')).toHaveText('13');
    await expect(page.getByText('Local Fitness Club').first()).toBeVisible();
  });

  test('6. Cancel guide opens from a subscription and Plan to cancel savings update', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('#btn-try-sample').click();

    await page.getByRole('link', { name: /Netflix/i }).first().click();
    await expect(page.getByTestId('cancel-guide')).toContainText('Cancel or pause Netflix');
    await expect(page.getByTestId('cancel-guide')).toContainText('Last checked:');

    await page.locator('#btn-intent-cancel').click();
    await expect(page.getByTestId('detail-savings-summary')).toContainText('₹649/mo');

    await page.getByRole('link', { name: /Back to dashboard/i }).click();
    await expect(page.getByTestId('potential-savings-card')).toContainText('₹649/month');
    await expect(page.getByTestId('potential-savings-card')).toContainText('₹7,788/year');
  });

  test('7. .ics export downloads a valid calendar file', async ({ page }) => {
    await page.goto('/');
    await page.locator('#btn-try-sample').click();
    await expect(page).toHaveURL(/\/dashboard\/?$/);

    const downloadPromise = page.waitForEvent('download');
    await page.locator('#btn-export-all-ics').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('autopay-reminders.ics');

    const filePath = await download.path();
    expect(filePath).not.toBeNull();
    const content = fs.readFileSync(filePath!, 'utf-8');
    expect(content).toContain('BEGIN:VCALENDAR');
    expect(content).toContain('BEGIN:VEVENT');
    expect(content).toContain('Netflix');
    expect(content).toContain('END:VCALENDAR');
  });

  test('8 & 9. Data persists after reload, and Delete all my data empties storage', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('#btn-try-sample').click();
    await expect(page.getByTestId('kpi-active-count')).toHaveText('12');

    // Reload dashboard — IndexedDB persistence must survive
    await page.reload();
    await expect(page.getByTestId('kpi-active-count')).toHaveText('12');

    // Go to Settings and delete all data
    await page.goto('/settings/');
    await expect(page.getByTestId('stored-message-count')).not.toHaveText('0');
    await page.locator('#btn-delete-all').click();
    await page.locator('#btn-confirm-delete-all').click();

    await expect(page.getByTestId('stored-message-count')).toHaveText('0');
    await expect(page.getByTestId('settings-status')).toContainText('permanently deleted');

    // Reload dashboard -> empty state
    await page.goto('/dashboard/');
    await expect(page.getByText(/No data yet/i)).toBeVisible();
  });

  test('10. Privacy test: zero non-same-origin requests and zero user data sent over network', async ({
    page,
    baseURL,
  }) => {
    const allowedOrigin = new URL(baseURL!).origin;
    const canary = 'CANARY_PRIVACY_TOKEN_99182';
    const violations: string[] = [];

    page.on('request', (req) => {
      const url = req.url();
      if (url.startsWith('blob:') || url.startsWith('data:')) return;
      const reqOrigin = new URL(url).origin;
      if (reqOrigin !== allowedOrigin) {
        violations.push(`External origin request: ${url}`);
      }
      const postData = req.postData() ?? '';
      if (url.includes(canary) || postData.includes(canary)) {
        violations.push(`User canary data leaked in request: ${url}`);
      }
      if (req.method() !== 'GET' && req.method() !== 'HEAD') {
        violations.push(`Unexpected mutating network request (${req.method()}): ${url}`);
      }
    });

    // Flow A: Sample data
    await page.goto('/');
    await page.locator('#btn-try-sample').click();
    await expect(page.getByTestId('kpi-active-count')).toHaveText('12');

    // Flow B: Paste with secret canary token
    await page.goto('/import/');
    await page
      .locator('#paste-sms-input')
      .fill(
        `VM-HDFCBK: Rs.649.00 debited at ${canary} via UPI AutoPay on 05-11-26.\n\nVM-HDFCBK: Rs.649.00 debited at ${canary} via UPI AutoPay on 05-12-26.`
      );
    await page.locator('#btn-parse-pasted').click();
    await expect(page.getByTestId('import-summary')).toContainText('Read 2 messages');

    // Flow C: XML upload & CSV upload
    await page.locator('#tab-xml').click();
    await page.locator('#xml-file-input').setInputFiles(XML_FIXTURE);
    await expect(page.getByTestId('import-summary')).toBeVisible();

    await page.locator('#tab-csv').click();
    await page.locator('#csv-file-input').setInputFiles(CSV_FIXTURE);
    await page.locator('#btn-confirm-csv').click();
    await expect(page.getByTestId('import-summary')).toBeVisible();

    expect(violations).toEqual([]);
  });

  test('11. Offline test: after first load, the app works with network disabled', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await page.locator('#btn-try-sample').click();
    await expect(page.getByTestId('kpi-active-count')).toHaveText('12');

    // Wait for service worker to become ready and active
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    // One online reload ensures the active SW controls the page and caches dashboard chunks
    await page.reload();
    await expect(page.getByTestId('kpi-active-count')).toHaveText('12');

    // Disable network completely
    await context.setOffline(true);

    // Reload dashboard while offline — must serve from SW cache and render IndexedDB data!
    await page.reload();
    await expect(page.getByTestId('kpi-active-count')).toHaveText('12');
    await expect(page.getByText('Netflix').first()).toBeVisible();

    await context.setOffline(false);
  });

  test('12. Accessibility: axe-core scan on landing, dashboard, detail, import, and settings with zero serious/critical violations', async ({
    page,
  }) => {
    const checkAxe = async (label: string) => {
      const results = await new AxeBuilder({ page }).analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical'
      );
      expect(
        severe,
        `Axe severe violations on ${label}: ${JSON.stringify(severe, null, 2)}`
      ).toEqual([]);
    };

    // 1. Landing page
    await page.goto('/');
    await checkAxe('landing');

    // 2. Load sample -> Dashboard
    await page.locator('#btn-try-sample').click();
    await expect(page.getByTestId('kpi-active-count')).toHaveText('12');
    await checkAxe('dashboard');

    // 3. Detail view
    await page.getByRole('link', { name: /Netflix/i }).first().click();
    await expect(page.getByTestId('cancel-guide')).toBeVisible();
    await checkAxe('detail');

    // 4. Import page
    await page.goto('/import/');
    await expect(page.locator('#paste-sms-input')).toBeVisible();
    await checkAxe('import');

    // 5. Settings page
    await page.goto('/settings/');
    await expect(page.locator('#btn-delete-all')).toBeVisible();
    await checkAxe('settings');
  });
});
