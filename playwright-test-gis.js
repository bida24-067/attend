const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const TARGET_URL = process.env.TARGET_URL || 'http://localhost:3099';
const ARTIFACT_DIR = process.env.PW_ARTIFACT_DIR || os.tmpdir();
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

(async () => {
  const headless = process.env.PW_HEADLESS === 'true';
  const browser = await chromium.launch({ headless });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('/api/auth/me')) {
      httpErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  try {
    console.log('1. Testing Sign-In Page (/) ...');
    await page.goto(TARGET_URL, { waitUntil: 'networkidle' });
    await page.getByText('Sign in to GIS Portal').waitFor();

    // Verify no gradients on body/elements
    const hasGradient = await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('*'));
      return els.some((el) => {
        const bg = getComputedStyle(el).backgroundImage;
        return bg && bg !== 'none' && bg.includes('gradient');
      });
    });
    assert(!hasGradient, 'Found CSS gradient on /');

    // Test role tabs & toggles
    await page.getByRole('button', { name: 'Admin Office', exact: true }).click();
    await page.getByRole('button', { name: 'Teacher', exact: true }).click();
    await page.getByRole('button', { name: 'Parent', exact: true }).click();
    await page.getByRole('button', { name: 'Student', exact: true }).click();

    // Student login with Admission ID + 4-digit PIN
    await page.getByRole('button', { name: /Sign In with Student PIN/i }).click();
    await page.waitForURL('**/student');
    await page.getByRole('heading', { name: 'Student Notice Board' }).waitFor();
    console.log('   ✓ Student logged in and landed on primary Notice Board (/student)');

    // 2. Test /student Notice Board filters, expand, copy, and navigate to Attendance
    await page.getByRole('button', { name: 'Pinned' }).click();
    await page.getByRole('button', { name: 'All School' }).click();
    const readFullBtn = page.getByRole('button', { name: 'Read full notice' }).first();
    await readFullBtn.click();
    await page.getByRole('button', { name: 'Show less' }).first().waitFor();
    await page.getByRole('button', { name: 'Copy WhatsApp Summary' }).first().click();

    // Navigate to /student/attendance via Attendance CTA
    await page.getByRole('link', { name: /Attendance/i }).first().click();
    await page.waitForURL('**/student/attendance');
    await page.getByRole('heading', { name: 'My Attendance' }).waitFor();
    console.log('   ✓ Navigated to /student/attendance');

    // Use quick-fill active session hint and submit 6-digit code
    const hintBtn = page.getByRole('button', { name: /Use \d{6}/ }).first();
    await hintBtn.waitFor();
    await hintBtn.click();
    await page.getByRole('button', { name: 'Submit Check-In' }).click();
    await page.getByText(/Attendance recorded for/i).waitFor();
    await page.getByRole('heading', { name: 'Subject Attendance Overview' }).waitFor();
    await page.getByRole('heading', { name: 'Past Attendance History' }).waitFor();
    console.log('   ✓ Student 6-digit OTP check-in & history verified');

    // Back arrow to /student
    await page.getByRole('link', { name: 'Back to Notice Board' }).click();
    await page.waitForURL('**/student');
    console.log('   ✓ Back to Notice Board works');

    // 3. Demo Switch -> Teacher
    console.log('2. Testing Teacher Portal (/teacher) ...');
    await page.getByRole('button', { name: 'Teacher', exact: true }).click();
    await page.waitForURL('**/teacher');
    await page.getByRole('heading', { name: 'Teacher Dashboard' }).waitFor();

    // Filter forms & timetable days
    await page.getByRole('button', { name: 'Form 4', exact: true }).first().click();
    await page.getByRole('button', { name: 'All Forms', exact: true }).click();
    await page.getByRole('button', { name: /Tuesday/i }).click();
    await page.getByRole('button', { name: /Monday/i }).click();

    // Open Create Attendance Session modal -> create Ad-Hoc session
    await page.getByRole('button', { name: /Create Attendance Session/i }).click();
    await page.getByRole('heading', { name: 'Create Attendance Session' }).waitFor();
    await page.getByRole('button', { name: 'Ad-Hoc / Cover' }).click();
    await page.getByPlaceholder(/IGCSE Revision Clinic/i).fill('Playwright Smoke Test Revision');
    await page.getByRole('button', { name: '10 mins' }).click();
    await page.getByRole('button', { name: 'Generate 6-Digit Code' }).click();

    await page.waitForURL('**/teacher/session/*');
    await page.getByText('Classroom Smartboard Projector').waitFor();
    console.log('   ✓ Teacher created session & opened Smartboard Projector Mode');

    // Test Projector controls
    await page.getByRole('button', { name: /\+5 Mins/i }).click();
    await page.getByRole('button', { name: /Exit Projector/i }).click();

    // Test Quick-Tap Roster
    await page.getByRole('heading', { name: 'Quick-Tap Roster' }).waitFor();
    await page.getByRole('button', { name: /Pre-Mark Unchecked Present/i }).click();
    const lateBtn = page.getByRole('button', { name: 'Late', exact: true }).first();
    if (await lateBtn.isVisible()) {
      await lateBtn.click();
    }
    await page.getByRole('button', { name: /Save Roster/i }).click();
    await page.getByText('Roster saved').waitFor();

    // Reopen Projector & Exit, then Close Session
    await page.getByRole('button', { name: /Open Projector Mode/i }).click();
    await page.getByRole('button', { name: /Exit Projector/i }).click();
    await page.getByRole('button', { name: /Close & Mark Absentees/i }).click();
    await page.getByText('Session closed').waitFor();
    console.log('   ✓ Quick-Tap Roster saved and session closed');

    // Back to /teacher and post a notice
    await page.getByRole('link', { name: 'Teacher Dashboard' }).click();
    await page.waitForURL('**/teacher');
    await page.getByRole('button', { name: /Post Notice/i }).click();
    await page.getByPlaceholder('Notice headline').fill('Smoke Test Assembly Notice');
    await page.getByPlaceholder(/Write clear instructions/i).fill('All Forms 1–4 report to Main Hall.');
    await page.getByRole('button', { name: 'Publish Notice' }).click();
    await page.getByText('Smoke Test Assembly Notice').waitFor();
    console.log('   ✓ Teacher published notice');

    // 4. Demo Switch -> Parent
    console.log('3. Testing Parent Portal (/parent) ...');
    await page.getByRole('button', { name: 'Parent', exact: true }).click();
    await page.waitForURL('**/parent');
    await page.getByRole('heading', { name: 'Parent Portal' }).waitFor();

    // Switch to second child (Mpho Modise) who has an absent record
    await page.getByRole('button', { name: /Mpho Modise/i }).click();
    await page.getByRole('button', { name: /Submit Excuse Note/i }).first().click();
    await page.getByPlaceholder(/Explain the absence/i).fill('Dental appointment at Gaborone Clinic.');
    await page.getByRole('button', { name: 'Send to GIS Admin' }).click();
    await page.getByText('Dental appointment at Gaborone Clinic.').waitFor();
    console.log('   ✓ Parent child switch & excuse submission verified');

    // 5. Demo Switch -> Admin
    console.log('4. Testing Admin Portal (/admin) ...');
    await page.getByRole('button', { name: 'Admin', exact: true }).click();
    await page.waitForURL('**/admin');
    await page.getByRole('heading', { name: 'GIS Admin Office' }).waitFor();

    // Verify no Form 5 or Form 6
    const bodyText = await page.locator('body').innerText();
    assert(!/Form 5|Form 6/i.test(bodyText), 'Found forbidden Form 5/Form 6 text on Admin page');

    // Test CSV Bulk Importer + Printable PIN Sheet
    await page.getByRole('button', { name: 'Load Sample CSV' }).click();
    await page.getByRole('button', { name: /Import 3 Row/i }).click();
    await page.getByRole('heading', { name: 'Printable Student Check-In PIN Sheet' }).waitFor();
    console.log('   ✓ Admin CSV import & Printable PIN Sheet verified');

    // Test Excuse Approval
    await page.getByRole('button', { name: /Approve Excused/i }).first().click();
    await page.getByText('Excuse approved').waitFor();
    console.log('   ✓ Admin excuse approval verified');

    // Test Post Pinned Notice
    await page.getByRole('button', { name: /Post Pinned Notice/i }).click();
    await page.getByPlaceholder('Official announcement title').fill('Admin Pinned Smoke Test');
    await page.getByPlaceholder('Write official announcement...').fill('Mid-term break starts Friday.');
    await page.getByRole('button', { name: 'Publish Notice' }).click();
    await page.getByText('Admin Pinned Smoke Test').waitFor();
    console.log('   ✓ Admin pinned notice verified');

    // Mobile responsive check + drawer + Sign Out
    console.log('5. Testing mobile responsive drawer & Sign Out ...');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await page.waitForURL(`${TARGET_URL}/`);
    await page.getByText('Sign in to GIS Portal').waitFor();
    console.log('   ✓ Mobile drawer & Sign Out verified');

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'smoke-final-login.png'), fullPage: true });

    console.log('\n--- SUMMARY ---');
    console.log('Console errors:', consoleErrors.length);
    console.log('Page errors:', pageErrors.length);
    console.log('HTTP >=400 errors:', httpErrors.length);
    if (consoleErrors.length) console.error('Console Errors:', consoleErrors);
    if (pageErrors.length) console.error('Page Errors:', pageErrors);
    if (httpErrors.length) console.error('HTTP Errors:', httpErrors);

    assert(consoleErrors.length === 0, `Console errors detected: ${consoleErrors.join('; ')}`);
    assert(pageErrors.length === 0, `Uncaught page errors detected: ${pageErrors.join('; ')}`);
    assert(httpErrors.length === 0, `HTTP errors detected: ${httpErrors.join('; ')}`);

    console.log('ALL PLAYWRIGHT SMOKE CHECKS PASSED!');
  } finally {
    await browser.close();
  }
})();
