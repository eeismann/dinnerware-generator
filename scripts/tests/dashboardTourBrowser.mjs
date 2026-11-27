// Dashboard intro tour and app list, in a real browser with its own Vite port
// and a fresh browser context (never touches the user's projects).
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const pass = (msg) => console.log(`[PASS] ${msg}`);
const server = await createServer({ configFile: false, logLevel: 'error',
    optimizeDeps: { include: ['react', 'react-dom/client', 'react/jsx-runtime'] },
    server: { host: '127.0.0.1', port: 0, open: false,
        watch: { ignored: ['**/output/**', '**/.agents/**', '**/.claude/**', '**/.playwright-cli/**'] } } });
let browser;
try {
    await server.listen();
    const base = `http://127.0.0.1:${server.httpServer.address().port}`;
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));

    // First visit: the tour opens on its own
    await page.goto(`${base}/dashboard.html`);
    const tour = page.locator('#introTourModal');
    await tour.waitFor({ state: 'visible' });
    await page.locator('.ceramics-demo .ss-stage').waitFor();
    const stage = await page.locator('.ceramics-demo .ss-stage').elementHandle();
    const title = () => page.locator('#tourTitle').textContent();
    assert.equal(await title(), 'Welcome to Playground Ceramics');
    assert.equal(await page.locator('#tourBack').textContent(), 'Skip');
    pass('first visit opens the intro tour');

    // Next through every step; arrow keys and dots move too
    const titles = [await title()];
    for (let i = 0; i < 4; i++) {
        await page.locator('#tourNext').click();
        titles.push(await title());
    }
    assert.deepEqual(titles, ['Welcome to Playground Ceramics', 'Start with a form', 'Add handles and molds', 'Inside a generator', 'Your projects']);
    assert.equal(await page.locator('#tourNext').textContent(), 'Create a project');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await title(), 'Inside a generator');
    await page.locator('.tour-dot').nth(1).click();
    assert.equal(await title(), 'Start with a form');
    const forms = await page.locator('.tour-cols b').allTextContents();
    assert.deepEqual(forms, ['Dinnerware Set', 'Vessel', 'Bezier Vessel']);
    pass('five steps, Next/Back, arrow keys and dots; the form step lists Bezier Vessel');

    // Navigation retains the stage; an interrupted drag cannot update a new step.
    assert.equal(await stage.evaluate(el => el === document.querySelector('.ceramics-demo .ss-stage')), true);
    await page.locator('.tour-dot').nth(3).click();
    await page.waitForFunction(() => document.querySelector('.ss-stage')?.dataset.mark === 'reshape');
    await page.locator('.tour-dot').nth(2).click();
    await page.locator('.tour-dot').nth(4).click();
    await page.waitForFunction(() => document.querySelector('.ceramics-picture')?.dataset.step === '4');
    await page.waitForFunction(() => document.querySelector('.demo-project-card')?.dataset.saved === 'true');
    assert.equal(await stage.evaluate(el => el === document.querySelector('.ceramics-demo .ss-stage')), true);
    pass('rapid changes interrupt the demo safely and retain the stage');

    // The last step hands off to the New Project chooser
    await page.locator('.tour-dot').nth(4).click();
    await page.locator('#tourNext').click();
    await tour.waitFor({ state: 'hidden' });
    assert.equal(await page.locator('.ceramics-demo').count(), 0, 'closing unmounts the animation runtime');
    await page.locator('#appSelectModal').waitFor({ state: 'visible' });
    const apps = await page.locator('#appSelectModal .app-select-title').allTextContents();
    assert.ok(apps.includes('Bezier Vessel'), 'Bezier Vessel offered');
    assert.ok(!apps.some(a => /V2|V3/.test(a)), `no V2/V3 names in the chooser (${apps.join(', ')})`);
    assert.equal(await page.locator('#appSelectModal [data-app="vessel-v3"]').count(), 0);
    await page.locator('#btnCancelAppSelect').click();
    pass(`"Create a project" opens the chooser: ${apps.join(', ')}`);

    // Seen: not shown again; Settings → Intro Tour and the empty state reopen it
    await page.reload();
    await page.locator('#projectsGrid').waitFor({ state: 'attached' });
    await page.waitForTimeout(300);
    assert.equal(await tour.isVisible(), false, 'tour stays closed once seen');
    await page.locator('#btnSettings').click();
    await page.locator('#btnIntroTour').click();
    await tour.waitFor({ state: 'visible' });
    assert.equal(await title(), 'Welcome to Playground Ceramics');
    await page.keyboard.press('Escape');
    await tour.waitFor({ state: 'hidden' });
    await page.locator('#btnEmptyTour').click();
    await tour.waitFor({ state: 'visible' });
    await page.locator('#tourBack').click();
    await tour.waitFor({ state: 'hidden' });
    pass('once seen it stays closed; Settings → Intro Tour, the empty state link, Escape and Skip work');

    // Light mode styling follows the DialKit tokens
    await page.locator('#btnSettings').click();
    await page.locator('#btnModeToggle').click();
    await page.keyboard.press('Escape');
    await page.locator('#btnEmptyTour').click();
    const bg = await page.locator('.tour-content').evaluate(el => getComputedStyle(el).backgroundColor);
    assert.notEqual(bg, 'rgb(33, 33, 33)', 'light mode dialog background');
    await page.keyboard.press('Escape');
    pass(`tour follows light mode (${bg})`);

    // A fresh phone visit uses its own layout, and reduced motion shows the payoff.
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const phonePage = await phone.newPage();
    phonePage.on('pageerror', error => errors.push(error.message));
    await phonePage.goto(`${base}/dashboard.html`);
    await phonePage.waitForFunction(() => document.querySelector('.ceramics-demo .ss-stage')?.dataset.layout === 'compact');
    await phonePage.locator('.tour-dot').nth(3).click();
    assert.equal(await phonePage.locator('.demo-number').textContent(), '68%');
    await phonePage.locator('.tour-dot').nth(4).click();
    assert.equal(await phonePage.locator('.demo-project-card').first().getAttribute('data-saved'), 'true');
    const action = await phonePage.locator('#tourNext').boundingBox();
    assert.ok(action.x >= 0 && action.x + action.width <= 390 && action.y + action.height <= 844, 'phone CTA stays in view');
    await phonePage.keyboard.press('Escape');
    assert.equal(await phonePage.locator('.ceramics-demo').count(), 0);
    await phone.close();
    pass('compact layout, complete reduced-motion posters, visible phone CTA and cleanup');

    // Vessel V3 is retired: its page sends you back to the dashboard
    await page.goto(`${base}/vessel-v3-generator/index.html`);
    await page.waitForURL('**/dashboard.html');
    pass('the Vessel V3 page redirects to the dashboard');

    assert.deepEqual(errors, [], 'no page errors');
    pass('no page errors');
    console.log('\nDashboard tour browser workflow: all checks passed.');
} finally {
    await browser?.close();
    await server.close();
}
