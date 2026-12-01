// Walks the whole funnel in a real browser, the way a visitor on a phone would:
// watch, answer a question, check availability, register, confirm the call, go back to the film.
//
//   npm run dev
//   npm run test:e2e [base-url]        default http://localhost:4321
//
// It uses installed Google Chrome because the video is H.264, and the ?demo gates so access opens after 45 seconds.
// It registers one lead in whichever database the server is using.
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://localhost:4321';
const results = [];

function check(name, passed, detail = '') {
  results.push(passed);
  console.log(`${passed ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 393, height: 660 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));

const text = (selector) => page.locator(selector).innerText();
const view = () => page.locator('#page').getAttribute('data-view');
const buttonIsReady = () => page.waitForFunction(() => !document.querySelector('#action').hasAttribute('data-waiting'), null, { timeout: 90_000 });
const settle = () => page.waitForTimeout(900);

try {
  await page.goto(`${base}/?demo`, { waitUntil: 'load' });
  check('the first screen offers to play', (await text('#actionLabel')) === 'Play with sound');

  await page.click('#action');
  await page.waitForFunction(() => document.querySelector('#briefing').currentTime > 2, null, { timeout: 30_000 });
  check('the film plays', true);
  // Sound is a separate track in this stream; Chrome reports how much of it has been decoded.
  await page.waitForFunction(() => (document.querySelector('#briefing').webkitAudioDecodedByteCount ?? 1) > 0, null, { timeout: 15_000 }).then(
    () => check('the film has sound', true),
    () => check('the film has sound', false, 'no audio was decoded'),
  );
  check('the film is not muted', await page.evaluate(() => { const film = document.querySelector('#briefing'); return !film.muted && film.volume > 0; }));
  check('the live notes are showing', (await view()) === 'live' && (await text('#note')).length > 0);

  await page.waitForSelector('.checkpoint:not([hidden])', { timeout: 60_000 });
  await page.tap('.checkpoint:not([hidden]) button[data-answer="Never"]');
  check('a checkpoint question takes an answer', true);

  await page.waitForFunction(() => document.querySelector('#actionLabel').textContent === 'Check availability', null, { timeout: 60_000 });
  check('access opens', true);

  await page.click('#action');
  await page.waitForFunction(() => document.querySelector('#actionLabel').textContent === 'Claim my spot', null, { timeout: 30_000 });
  check('a spot is held', /of 250 spots left/.test(await text('#placesNote')), await text('#placesNote'));

  await page.click('#action');
  await settle();
  await page.click('#action');
  check('empty fields are refused with a message each', (await page.locator('.view-details .error:not([hidden])').count()) === 2);

  await page.fill('#firstName', 'Test');
  await page.fill('#lastName', 'Visitor');
  await page.press('#lastName', 'Enter');
  await settle();
  await page.fill('#email', 'test.visitor@example.com');
  await page.press('#email', 'Enter');
  await settle();
  await page.fill('#phone', '+44 7700 900123');
  await page.check('#consent');
  await page.click('#action');
  await page.waitForFunction(() => document.querySelector('#page').dataset.view === 'call', null, { timeout: 15_000 });
  check('the lead is accepted and the call step opens', true);
  check('the call step shows the visitor their answer', (await text('.view-call [data-told]')).includes('New to trading'));

  await buttonIsReady();
  await page.click('#action');
  await settle();
  check('the call is confirmed', (await view()) === 'done' && (await text('#doneTitle')).includes('Test'));
  check('the next steps show the summary again', (await text('.view-done [data-told]')).includes('New to trading'));

  await page.click('#doneClose');
  await settle();
  check('the visitor can go back to the film, with the call card in view', (await view()) === 'live' && (await page.locator('#activity').isVisible()));

  check('no script errors', pageErrors.length === 0, pageErrors.join('; '));
} catch (error) {
  check('the journey completed', false, error.message.split('\n')[0]);
} finally {
  await browser.close();
}

const failed = results.filter((passed) => !passed).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
