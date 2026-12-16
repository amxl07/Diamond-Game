// The browser walk (Phase 5): every Hackathon route for owner, coach and admin, and Diamond's routes for every role,
// at 390 px and 1280 px, with no console errors and no "could not be opened". Then, with --flows, the scripted flows:
// a full Mission 1 from enrolment to Confirmed (no weekly check-in: switched off, HK-1), a resubmission, a refused Anchor lock that
// succeeds after the coach's checks, a Mission 4 test restart after a Version B edit, a standby week, and Mission 5 from
// mid-test to Confirmed. Screenshots of the sign-in page, every role's home, the coach review and an owner's form at
// both widths go to docs/hackathon/screens/ (SCHEME=dark for dark mode).
//
// Playwright is not a dependency of this repository. Point PLAYWRIGHT at an installed copy (a module name or a file
// URL), and run against a dev server started on fresh data (the flows change it):
//   DATA_DIR=/tmp/hk-walk PORT=8799 npm run dev        (after npm run build)
//   PLAYWRIGHT=file:///…/node_modules/playwright/index.mjs BASE=http://localhost:8799 node scripts/hackathon/walk.mjs --flows
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const BASE = process.env.BASE || 'http://localhost:8787';
const SCHEME = process.env.SCHEME || 'light'; // SCHEME=dark walks in dark mode; SHOTS_DIR puts the screenshots elsewhere
const SHOTS = process.env.SHOTS_DIR ? process.env.SHOTS_DIR.replace(/[\\/]?$/, '/') : fileURLToPath(new URL('../../docs/hackathon/screens/', import.meta.url));
const WIDTHS = [[390, 844], [1280, 900]];
const flows = process.argv.includes('--flows') || process.argv.includes('--only-flows'), walk = !process.argv.includes('--only-flows');

const api = async (path, body, token) => {
  const r = await fetch(BASE + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return r.json();
};
const tokenFor = async userId => (await api('/api/dev/login', { userId })).data.token;
const hk = async (token, fn, args = {}) => { const r = await api('/api/hk/call/' + fn, args, token); if (!r.ok) throw new Error(`${fn}: ${r.error}`); return r.data; };
const accounts = (await api('/api/dev/accounts')).data;
const person = (test, label) => { const a = accounts.find(test); if (!a) throw new Error('No account: ' + label); return a; };

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
const problems = [];
let visited = 0;

// A page signed in as userId at a width; errors on the console or the page are collected.
async function session(userId, [width, height]) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: SCHEME });
  const token = userId ? await tokenFor(userId) : null;
  if (token) await context.addInitScript(t => { try { sessionStorage.setItem('dg_token', t); } catch (e) { /* ignore */ } }, token);
  const page = await context.newPage();
  page.errors = [];
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  page.on('pageerror', e => page.errors.push(e.message));
  return { page, context, token };
}
async function settle(page) {
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => !document.querySelector('.skel-wrap'), null, { timeout: 15000 });
}
// A full page load each time (a new query string): a hash change alone would let the checks read the page before the
// new route has rendered.
let loads = 0;
const open = async (page, route) => { await page.goto(`${BASE}/?n=${++loads}#/${route}`); await settle(page); };
async function visit(page, route, who, width) {
  await open(page, route);
  visited++;
  const text = await page.locator('main').innerText();
  const bad = page.errors.splice(0).filter(e => !(who === 'signed out' && /status of 401/.test(e))); // the sign-in page asks who you are first
  if (/This could not be opened|There is no such page/.test(text)) bad.push('Page says: ' + text.split('\n').find(l => /could not|no such page/.test(l)));
  const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wider > 1) bad.push(`The page is ${wider}px wider than the screen`);
  if (bad.length) problems.push(`${who} ${width}px #/${route}: ${bad.join(' | ')}`);
}

/* ---------------- the walk ---------------- */
const hkOwners = accounts.filter(a => a.hkRole === 'owner'), hkCoaches = accounts.filter(a => a.hkRole === 'coach'), hkAdmin = person(a => a.hkRole === 'admin', 'Hackathon admin');
const george = person(a => /Mathew Auto Parts/.test(a.hkLabel || ''), 'owner on Mission 4'), benny = person(a => a.hkRole === 'coach' && /Benny/.test(a.name), 'second coach');
const nisha = person(a => /Thomas Printers/.test(a.hkLabel || ''), 'owner mid-way through the handover test');
const rahul = person(a => /Nambiar Cold Storage/.test(a.hkLabel || ''), 'owner with Missions 5 to 7 confirmed, part way through Mission 8');
const divya = person(a => /Krishnan Textiles/.test(a.hkLabel || ''), 'owner part way through Mission 6');
const arjun = person(a => /Pillai Cartons/.test(a.hkLabel || ''), 'owner part way through Mission 7');
const kavya = person(a => /Raman Steel Tubes/.test(a.hkLabel || ''), 'owner part way through Mission 9');
const asha0 = person(a => a.hkRole === 'coach' && /Asha/.test(a.name), 'first coach'), ashaToken0 = await tokenFor(asha0.id);
const kavyaOwner = (await hk(ashaToken0, 'owners')).find(o => o.business.startsWith('Raman Steel Tubes'));
const m8Review = (await hk(ashaToken0, 'ownerFile', { ownerId: kavyaOwner.ownerId })).reviews.find(r => r.missionId === 'M8').submissionId; // owner 11, Mission 8 Confirmed
const bennyToken = await tokenFor(benny.id);
const queue = await hk(bennyToken, 'queue');
const ownersOfBenny = await hk(bennyToken, 'owners');
const rahulFile = await hk(bennyToken, 'ownerFile', { ownerId: ownersOfBenny.find(o => o.business.startsWith('Nambiar')).ownerId });
const [m5Review, m6Review, m7Review] = ['M5', 'M6', 'M7'].map(id => rahulFile.reviews.find(r => r.missionId === id).submissionId);
const hkRoutes = {
  owner: ['hk', 'hk/mission', 'hk/mission/M1', 'hk/mission/M2', 'hk/mission/M3', 'hk/mission/M4', 'hk/record/M1-A', 'hk/record/M1-C', 'hk/record/M1-E/2', 'hk/record/M1-D2/1',
    'hk/record/M2-A', 'hk/record/M2-C', 'hk/record/M2-F', 'hk/record/M3-E', 'hk/record/M3-F', 'hk/record/M4-A', 'hk/record/M4-E', 'hk/record/M4-G',
    'hk/mission/M5', ...['M5-A', 'M5-B', 'M5-C', 'M5-D', 'M5-E', 'M5-F', 'M5-G', 'M5-H'].map(id => 'hk/record/' + id),
    'hk/mission/M6', ...['M6-A', 'M6-C/1', 'M6-D/1', 'M6-E', 'M6-F', 'M6-G', 'M6-H'].map(id => 'hk/record/' + id),
    'hk/mission/M7', ...['M7-A', 'M7-B', 'M7-C', 'M7-D', 'M7-E', 'M7-F', 'M7-G', 'M7-H', 'M7-I'].map(id => 'hk/record/' + id),
    'hk/mission/M8', ...['M8-A', 'M8-B', 'M8-C', 'M8-D', 'M8-E', 'M8-F', 'M8-G'].map(id => 'hk/record/' + id),
    'hk/mission/M9', ...['M9-A', 'M9-B', 'M9-C', 'M9-D', 'M9-E', 'M9-F', 'M9-G', 'M9-H', 'M9-I', 'M9-J', 'M9-M'].map(id => 'hk/record/' + id), 'hk/foundation'], // no check-in (HK-1) and no owner scorecard (HK-55) since 9 December 2026
  coach: ['hk', ...queue.map(q => 'hk/review/' + q.submissionId), 'hk/review/' + m5Review, 'hk/review/' + m6Review, 'hk/review/' + m7Review, 'hk/owners', ...ownersOfBenny.map(o => 'hk/owner/' + o.ownerId), 'hk/record/' + ownersOfBenny[0].ownerId + '/M1-C', 'hk/scorecard/' + ownersOfBenny.at(-1).ownerId + '/checkpoint_1', 'hk/patterns'],
  admin: ['hk', 'hk/people', 'hk/owners', 'hk/owner/' + ownersOfBenny[0].ownerId, 'hk/patterns', 'hk/settings', 'hk/audit'],
};
const diamondRoutes = { member: ['', 'steps', 'npr', 'board', 'profile'], coach: ['', 'readiness', 'reports', 'board'], partner: ['', 'witness'], admin: ['', 'people', 'holding', 'integrity', 'settings', 'audit', 'reports', 'board'] };
const walkers = [
  ...[george, hkOwners[0], hkOwners[1], nisha, rahul, divya, arjun, kavya].map(a => ['Hackathon owner ' + a.name, a.id, hkRoutes.owner]),
  ['Hackathon coach ' + benny.name, benny.id, hkRoutes.coach], ['Hackathon coach ' + asha0.name, asha0.id, ['hk', 'hk/owners', 'hk/patterns', 'hk/review/' + m8Review, 'hk/owner/' + kavyaOwner.ownerId]],
  ['Hackathon admin', hkAdmin.id, hkRoutes.admin],
  ...Object.entries(diamondRoutes).map(([role, routes]) => ['Diamond ' + role, person(a => a.role === role, 'Diamond ' + role).id, routes]),
];
for (const size of walk ? WIDTHS : []) {
  const sign = await session(null, size); // signed out: the picker, with both programmes' accounts
  await visit(sign.page, '', 'signed out', size[0]);
  for (const heading of ['Hackathon owners', 'Hackathon coaches', 'Hackathon admin', 'Members']) if (!(await sign.page.getByRole('heading', { name: heading }).count())) problems.push(`The account picker has no “${heading}” group at ${size[0]}px`);
  await sign.context.close();
  for (const [who, id, routes] of walkers) {
    const s = await session(id, size);
    for (const r of routes) await visit(s.page, r, who, size[0]);
    await s.context.close();
  }
}

// Screenshots at both widths: the sign-in page, every role's home in both programmes, the coach review and one of an
// owner's forms.
const shots = [['sign-in', null, ''], ['hk-sign-in', null, '/hackathon'], ['owner-home', george.id, 'hk'], ['owner-form', george.id, 'hk/record/M4-E'], ['coach-review', benny.id, 'hk/review/' + queue[0].submissionId],
  ['hk-coach-home', benny.id, 'hk'], ['hk-admin-home', hkAdmin.id, 'hk'], ...['member', 'coach', 'partner', 'admin'].map(r => ['diamond-' + r + '-home', person(a => a.role === r, r).id, ''])];
mkdirSync(SHOTS, { recursive: true });
for (const size of WIDTHS) for (const [name, id, route] of shots) {
  const x = await session(id, size);
  if (route.startsWith('/')) { await x.page.goto(BASE + route); await settle(x.page); } else await open(x.page, route); // /hackathon: its own page
  await x.page.screenshot({ path: `${SHOTS}${name}-${size[0]}.png`, fullPage: true }); await x.context.close();
}
console.log(`Walk: ${visited} page visits at ${WIDTHS.map(w => w[0]).join(' and ')} px.`);

/* ---------------- the flows ---------------- */
const steps = [];
// An action in the page and the backend answer it causes. (networkidle only waits for the page's first load.)
const saved = (page, fn, action) => Promise.all([page.waitForResponse(r => r.url().includes('/api/hk/call/' + fn)), action()]);
const step = (name, ok, detail = '') => { steps.push(`${ok ? 'pass' : 'FAIL'}  ${name}${detail ? ': ' + detail : ''}`); if (!ok) problems.push(`Flow step failed: ${name} ${detail}`); };
// The toast an action shows: the one that says what was expected, or an error (red) one, whichever comes first.
const toast = async (page, expected) => {
  const t = expected ? page.locator('.toast').filter({ hasText: expected }).or(page.locator('.toast.bad')) : page.locator('.toast');
  await t.first().waitFor({ timeout: 10000 }); const s = await t.first().innerText(); await t.first().click().catch(() => {}); return s;
};
const decide = async (page, submissionId, { fix, feedback } = {}) => {
  await open(page, 'hk/review/' + submissionId);
  for (const group of await page.locator('#checks .choices').all()) {
    const name = await group.locator('input').first().getAttribute('name');
    await saved(page, 'saveCoachRecord', () => group.getByLabel(name === 'ck-' + fix ? 'Needs fixing' : 'Pass', { exact: true }).check());
  }
  if (feedback) await page.getByLabel('Your feedback to the owner').fill(feedback);
  const name = feedback ? 'Ask for a resubmission' : /^Confirm Mission/;
  await page.getByRole('button', { name }).click();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab'); // past its last control, Tab goes round the dialog
  if (!(await page.getByRole('dialog').evaluate(d => d.contains(document.activeElement)))) problems.push('Tab left the dialog “' + name + '”');
  await page.getByRole('dialog').getByRole('button', { name }).click(); // the decision asks first
  return toast(page, feedback ? /Asked for a resubmission/ : /^Confirmed Mission/);
};

if (flows) {
  const S = await import('../../packages/hackathon/src/seed/demo-cohort.js');
  const adminTok = await tokenFor(hkAdmin.id), asha = hkCoaches.find(c => /Asha/.test(c.name));
  const call = token => async (fn, args) => api('/api/hk/call/' + fn, args, token);

  // 1. A full Mission 1, from enrolment to Confirmed.
  const a = await session(hkAdmin.id, WIDTHS[1]);
  await open(a.page, 'hk/people');
  await a.page.getByRole('tab', { name: 'Enrol an owner' }).click();
  await a.page.getByLabel("Owner's name").fill('Walk Owner (illustrative)');
  await a.page.getByLabel('Email').fill('walk.owner@example.com');
  await a.page.getByLabel('Business').fill('Walk Traders (illustrative)');
  await a.page.getByLabel('City').fill('Kochi');
  await a.page.getByLabel('Coach').selectOption({ label: asha.name });
  await a.page.getByRole('button', { name: 'Enrol the owner' }).click();
  step('Admin enrols an owner in the browser', /Enrolled the owner/.test(await toast(a.page, /Enrolled the owner/)));
  await a.context.close();
  const walker = (await api('/api/dev/accounts')).data.find(x => x.email === 'walk.owner@example.com');
  const w = await session(null, WIDTHS[0]);
  const NOTE = /seen only by you and your coach/;
  await w.page.goto(BASE + '/hackathon'); await settle(w.page);
  step('The Hackathon sign-in page shows the sign-in note (HK-66)', NOTE.test(await w.page.locator('body').innerText()));
  await w.page.goto(BASE + '/'); await settle(w.page);
  step('Diamond\'s sign-in page does not (HK-66)', !NOTE.test(await w.page.locator('body').innerText()));
  await w.page.getByRole('button', { name: /Walk Owner/ }).first().click(); await w.page.locator('.hk main').waitFor(); await settle(w.page);
  await w.page.locator('main').getByText(/Mission 1\. Mirror/).first().waitFor({ timeout: 10000 }).catch(() => {}); await settle(w.page);
  step('The new owner signs in from the picker and lands on the Hackathon home, with no privacy notice first (HK-66)', /Mission 1\. Mirror/.test(await w.page.locator('main').innerText()) && !(await w.page.getByRole('button', { name: "I've read this" }).count()));
  // HK-1 is switched off, and the Foundation items stay on their own page: the home asks for neither.
  step('The home asks for no weekly check-in and shows no Foundation items (HK-1)', !/check-in|check in|Foundation items|Day 1/i.test(await w.page.locator('main').innerText()));
  // In the browser: the boundary (fields save on blur), the first fire (a new row) and Scan Plan slot 1.
  await open(w.page, 'hk/record/M1-B');
  const b = S.boundary();
  for (const [i, f] of ['business_in_scope', 'operational_scope', 'exclusions'].entries()) { const input = w.page.locator('main textarea, main input[type=text]').nth(i); await input.fill(b[f]); await saved(w.page, 'saveRecord', () => input.blur()); }
  await w.page.reload(); await settle(w.page);
  step('Owner fills the Engagement Boundary in the browser; each field saved on blur', (await w.page.locator('main textarea, main input[type=text]').first().inputValue()) === b.business_in_scope);
  const wt = await tokenFor(walker.id), owner = call(wt);
  S.ok(await owner('saveRecord', { recordId: 'M1-C', values: { register: S.register() } }));
  await open(w.page, 'hk/record/M1-E/1');
  await saved(w.page, 'saveRecord', () => w.page.locator('main select').first().selectOption('P3'));
  await saved(w.page, 'saveRecord', () => w.page.getByLabel('Agreed', { exact: true }).check());
  await saved(w.page, 'saveRecord', () => w.page.getByLabel('I have recorded their consent').check());
  await saved(w.page, 'saveRecord', () => w.page.getByLabel(/I plan to record on my phone/).check());
  step('Owner fills Scan Plan slot 1 in the browser', (await (await owner('getRecord', { recordId: 'M1-E', instance: 1 })).data.data.consent_recorded) === true);
  // The rest of Mission 1 through the same API the screens use (it is long to type).
  S.ok(await owner('saveRecord', { recordId: 'M1-A', values: { fires: S.fires() } }));
  for (const n of [1, 2, 3]) {
    if (n > 1) S.ok(await owner('saveRecord', { recordId: 'M1-E', instance: n, values: S.slot(n) }));
    S.ok(await owner('saveRecord', { recordId: 'M1-D1', instance: n, values: S.scanRecord(n) }));
    S.ok(await owner('saveRecord', { recordId: 'M1-D2', instance: n, values: { entries: S.entries() } }));
  }
  await open(w.page, 'hk/mission/M1');
  await w.page.getByRole('button', { name: 'Submit Mission 1' }).click();
  step('Owner submits Mission 1 in the browser', /Submitted Mission 1/.test(await toast(w.page, /Submitted Mission 1/)));
  const ashaTok = await tokenFor(asha.id);
  const sub1 = (await hk(ashaTok, 'queue')).find(q => q.business === 'Walk Traders (illustrative)');
  const c = await session(asha.id, WIDTHS[1]);
  step('The coach confirms Mission 1 in the browser (K1, K2: Confirm is enabled once every check passes)', /Confirmed Mission 1/.test(await decide(c.page, sub1.submissionId)));
  await open(w.page, 'hk');
  step('Mission 2 opens and the Rod shows Mission 1 Confirmed (P3)', /Mission 2\. Anchor/.test(await w.page.locator('main').innerText()) && (await w.page.locator('.roddots .done').count()) === 1);

  // 2. A resubmission: the coach asks for one, the owner fixes what was marked and resubmits, the coach confirms.
  const sreeja = person(a => /Lakshmi Packaging/.test(a.hkLabel || ''), 'owner with Mission 1 waiting');
  const sub3 = (await hk(ashaTok, 'queue')).find(q => q.business.startsWith('Lakshmi Packaging'));
  step('The coach asks for a resubmission in the browser (K3: a fix and feedback)', /Asked for a resubmission/.test(await decide(c.page, sub3.submissionId, { fix: 'notes_verbatim', feedback: 'Scan 2 has nothing on where they get stuck, in their own words.' })));
  const s = await session(sreeja.id, WIDTHS[0]);
  await open(s.page, 'hk');
  step('The owner sees the feedback and the marked check on the home (D4-4)', /Scan 2 has nothing on where they get stuck/.test(await s.page.locator('main').innerText()));
  await open(s.page, 'hk/record/M1-D2/2');
  const form = s.page.locator('form.formcard');
  if (!(await form.count())) await s.page.getByRole('button', { name: /^Add entry/ }).click();
  await s.page.locator('form.formcard').getByLabel('Question').selectOption({ label: 'Where do you usually get stuck?' }); // HK-56
  await s.page.locator('form.formcard textarea').first().fill('I feel I am always chasing the truck');
  await saved(s.page, 'addRow', () => s.page.locator('form.formcard').getByRole('button', { name: /^Add/ }).click());
  await open(s.page, 'hk/mission/M1');
  await s.page.getByRole('button', { name: 'Resubmit Mission 1' }).click();
  step('The owner adds the missing entry and resubmits in the browser (R1, R7)', /Resubmitted Mission 1/.test(await toast(s.page, /Resubmitted Mission 1/)));
  const sub3b = (await hk(ashaTok, 'queue')).find(q => q.business.startsWith('Lakshmi Packaging'));
  step('The coach confirms the resubmission (R3)', /Confirmed Mission 1/.test(await decide(c.page, sub3b.submissionId)));

  // 3. A refused Anchor lock that succeeds once the coach's four-question checks pass.
  const anil = person(a => /Menon Steel/.test(a.hkLabel || ''), 'owner with Mission 2 waiting');
  const n = await session(anil.id, WIDTHS[1]);
  await open(n.page, 'hk/record/M2-F');
  await n.page.getByLabel(/^Type: /).fill('I name this Anchor in my own words.');
  await n.page.getByRole('button', { name: 'Lock my Anchor' }).click();
  step('Locking the Anchor is refused while the coach reviews (L5)', /^Your coach is reviewing Mission 2/.test(await toast(n.page, /Your coach is reviewing Mission 2/))); // HK-38: no rule ID for owners
  const bennyPage = await session(benny.id, WIDTHS[1]);
  const sub4 = (await hk(bennyToken, 'queue')).find(q => q.business.startsWith('Menon Steel'));
  step('The coach confirms Mission 2 in the browser', /Confirmed Mission 2/.test(await decide(bennyPage.page, sub4.submissionId)));
  await n.page.reload(); await settle(n.page);
  await n.page.getByLabel(/^Type: /).fill('I name this Anchor in my own words.');
  await n.page.getByRole('button', { name: 'Lock my Anchor' }).click();
  step('The Anchor locks once the four-question checks pass, with L7\'s notice', /Locked your Anchor\. Locking means/.test(await toast(n.page, /Locked your Anchor\. Locking means/)));

  // 4. A Mission 4 test restart after a Version B edit.
  const g = await session(george.id, WIDTHS[0]);
  await open(g.page, 'hk/record/M4-A');
  const role = g.page.getByLabel(/^Line 3/).first();
  await role.fill('Dispatch desk, day shift'); await role.blur();
  await g.page.getByRole('dialog', { name: 'Restart the test?' }).waitFor();
  await g.page.getByRole('button', { name: 'Change it and restart the test' }).click();
  step('A Version B edit asks to confirm, then saves a new version and restarts the test (L9)', /The test restarts/.test(await toast(g.page, /The test restarts/)));
  step('Version B is no longer in the test', (await (await call(await tokenFor(george.id))('getRecord', { recordId: 'M4-A' })).data.pinnedBy) === null);

  // 5. A standby week: the coach scores Checkpoint 1 (HK-55) and confirms Mission 3; the owner asks for a standby week in Mission 4.
  const fathima = person(a => /Rasheed Bakes/.test(a.hkLabel || ''), 'owner at Checkpoint 1');
  const fOwner = ownersOfBenny.find(o => o.business.startsWith('Rasheed Bakes'));
  await open(bennyPage.page, `hk/scorecard/${fOwner.ownerId}/checkpoint_1`);
  for (const [i, code] of ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'].entries()) await bennyPage.page.locator(`input[name="sc-${code}"]`).nth([2, 2, 1, 1, 0, 0][i]).check(); // scores 0 to 5, in order
  await bennyPage.page.getByRole('button', { name: 'Save the scores' }).click();
  step('The coach scores the six Checkpoint 1 parameters in the browser (SC-S7, HK-55)', /Saved the scores/.test(await toast(bennyPage.page, /Saved the scores/)) && (await hk(bennyToken, 'getScorecard', { ownerId: fOwner.ownerId, stage: 'checkpoint_1' })).status === 'Agreed');
  const sub5 = (await hk(bennyToken, 'queue')).find(q => q.business.startsWith('Rasheed Bakes'));
  step('The coach confirms Mission 3', /Confirmed Mission 3/.test(await decide(bennyPage.page, sub5.submissionId)));
  const f = await session(fathima.id, WIDTHS[0]);
  await open(f.page, 'hk/mission/M4');
  await f.page.getByLabel('A short note to your coach saying why').fill('Only two urgent orders are booked this week.');
  await f.page.getByRole('button', { name: 'Ask for a standby week' }).click();
  step('The owner asks for a standby week in the browser (S2)', /Asked for a standby week/.test(await toast(f.page, /Asked for a standby week/)));
  await settle(f.page);
  step('The mission shows the standby week, never as a penalty (S6)', /Standby weeks are there for this/.test(await f.page.locator('main').innerText()));
  // 6. Mission 5, from mid-test to Confirmed: the owner logs a third decision and makes the card Official in the
  // browser (L22), fills the four questions, submits; the coach confirms in the browser and Mission 6 opens (P18).
  const today = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
  const ni = await session(nisha.id, WIDTHS[0]), nOwner = call(await tokenFor(nisha.id));
  await open(ni.page, 'hk/mission/M5');
  step('The mission shows the handover test with the days left (L21)', /Handover test[\s\S]*days? left/.test(await ni.page.locator('main').innerText()));
  await open(ni.page, 'hk/record/M5-G');
  if (!(await ni.page.locator('form.formcard').count())) await ni.page.getByRole('button', { name: /^Add decision/ }).click();
  const row = ni.page.locator('form.formcard');
  await row.getByLabel('Date (real date)').fill(today);
  await row.getByLabel('Seat Card').selectOption('SC1'); // his records name the card on every row (HK-71)
  await row.getByLabel(/^The decision/).fill('The dispatch date of order 4630');
  await row.getByLabel('Seat without owner', { exact: true }).check();
  for (const [q, a] of [['Was it inside the limit?', 'Yes'], ['Was it escalated?', 'No']])
    await row.getByRole('radiogroup', { name: q }).getByLabel(a, { exact: true }).check();
  await row.getByLabel(/^The result/).fill('The order left on the date set');
  await saved(ni.page, 'addRow', () => row.getByRole('button', { name: /^Add/ }).click());
  step('The owner logs an observed decision in the browser, stamped by the app (L24)', (await nOwner('getRecord', { recordId: 'M5-G' })).data.rows.observed_decisions.length === 3);
  S.ok(await nOwner('saveRecord', { recordId: 'M5-H', values: S.result5() })); // the four questions, through the API the screen uses
  await open(ni.page, 'hk/record/M5-H');
  await ni.page.getByLabel(/^Type: /).fill(S.OFFICIAL);
  await ni.page.getByRole('button', { name: 'Make my card Official' }).click();
  step('The owner makes the card Official with the typed declaration (L22)', /Made your card Official/.test(await toast(ni.page, /Made your card Official/)));
  await open(ni.page, 'hk/mission/M5');
  await ni.page.getByRole('button', { name: 'Submit Mission 5' }).click();
  step('The owner submits Mission 5 in the browser (P17)', /Submitted Mission 5/.test(await toast(ni.page, /Submitted Mission 5/)));
  const sub6 = (await hk(ashaTok, 'queue')).find(q => q.business.startsWith('Thomas Printers') && q.missionId === 'M5');
  step('The coach confirms Mission 5 in the browser (his ten checks, M5-I)', /Confirmed Mission 5/.test(await decide(c.page, sub6.submissionId)));
  await open(ni.page, 'hk');
  step('Mission 5 is Confirmed on the Rod and Mission 6 opens (P18)', (await ni.page.locator('.roddots .done').count()) === 5 && /Mission 6/.test(await ni.page.locator('main').innerText()));

  // 7. Mission 6, from part way to Confirmed: the owner adds a hidden cost in the browser (its rupees kept as whole
  // paise, V14), the rest through the API the screens use, and submits; the coach confirms in the browser. One timeline
  // instance is on file, so Mission 7 waits for the second (P20).
  const dv = await session(divya.id, WIDTHS[0]), dOwner = call(await tokenFor(divya.id));
  await open(dv.page, 'hk/mission/M6');
  const m6text = await dv.page.locator('main').innerText();
  step('The mission shows the Revenue Timeline, each point proven or not (L27)', /Revenue Timeline[\s\S]*Order confirmed[\s\S]*Proven/.test(m6text));
  step('The expected figure stays on paper, in the worksheet\'s words (HK-59)', /fold it, and put it away/.test(m6text));
  await open(dv.page, 'hk/record/M6-F');
  if (!(await dv.page.locator('form.formcard').count())) await dv.page.getByRole('button', { name: /^Add hidden cost/ }).click();
  const cost = dv.page.locator('form.formcard');
  await cost.getByLabel('Real date (day/month/year)').fill(today);
  await cost.getByLabel('What kind of hidden cost').selectOption('Rework');
  await cost.getByLabel(/^What happened/).fill('The labels were printed again because the carton size changed after printing');
  await cost.getByLabel(/^The seat involved/).fill('The Dispatch Coordinator');
  await cost.getByLabel(/^Hours lost/).fill('3');
  await cost.getByLabel(/^Rupees/).fill('1,500');
  for (const [q, a] of [['Is the figure an estimate?', 'Yes'], ['Where does it show up in my accounts?', 'Nowhere']])
    await cost.getByRole('radiogroup', { name: q }).getByLabel(a, { exact: true }).check();
  await saved(dv.page, 'addRow', () => cost.getByRole('button', { name: /^Add/ }).click());
  step('The owner adds a hidden cost in the browser; its rupees are kept as whole paise (V14)', (await dOwner('getRecord', { recordId: 'M6-F' })).data.rows.hidden_costs[0].data.rupees === 150000);
  for (const i of [1, 2, 3, 4]) S.ok(await dOwner('addRow', { recordId: 'M6-F', table: 'hidden_costs', values: S.hiddenCost(i) }));
  S.ok(await dOwner('saveRecord', { recordId: 'M6-G', values: { energy_audit: S.audit() } }));
  S.ok(await dOwner('saveRecord', { recordId: 'M6-H', values: { commercial_decisions: [S.commercialDecision()] } }));
  await open(dv.page, 'hk/mission/M6');
  await dv.page.getByRole('button', { name: 'Submit Mission 6' }).click();
  step('The owner submits Mission 6 in the browser (P19)', /Submitted Mission 6/.test(await toast(dv.page, /Submitted Mission 6/)));
  const sub7 = (await hk(ashaTok, 'queue')).find(q => q.business.startsWith('Krishnan Textiles') && q.missionId === 'M6');
  await open(c.page, 'hk/review/' + sub7.submissionId);
  step('The review shows the hidden costs beside the step-in hours (A12)', /Hidden costs beside the step-in hours/.test(await c.page.locator('main').innerText()));
  step('The coach confirms Mission 6 in the browser (his nine checks, M6-J)', /Confirmed Mission 6/.test(await decide(c.page, sub7.submissionId)));
  const dHome = (await dOwner('home', {})).data;
  step('Mission 6 is Confirmed and Mission 7 waits for the second timeline instance (P20)',
    dHome.missions.find(m => m.missionId === 'M6').state === 'Confirmed' && dHome.missions.find(m => m.missionId === 'M7').state === 'Locked');

  // 8. Mission 7, from part way to Confirmed: the leaks, the Impact Trace, the number, the three figures and the stack
  // through the API the screens use; the freeze typed in the browser (L33), a correction note added there (L34), and the
  // submission; the coach confirms in the browser on his fourteen checks, and Mission 8 opens (P22).
  const ar = await session(arjun.id, WIDTHS[0]), aOwner = call(await tokenFor(arjun.id));
  S.ok(await aOwner('saveRecord', { recordId: 'M7-C', values: { leaks: [0, 1, 2].map(i => S.leak(i)) } }));
  S.ok(await aOwner('saveRecord', { recordId: 'M7-D', values: { patterns: S.impact() } }));
  S.ok(await aOwner('saveRecord', { recordId: 'M7-E', values: S.npr() }));
  S.ok(await aOwner('saveRecord', { recordId: 'M7-F', values: S.threeFigures() }));
  S.ok(await aOwner('saveRecord', { recordId: 'M7-G', values: S.stackAnswers() }));
  await open(ar.page, 'hk/mission/M7');
  step('The mission shows the three figures side by side (M7-F)', /Reported on Day 1[\s\S]*10\.0%[\s\S]*Verified from evidence[\s\S]*6\.6%/.test(await ar.page.locator('main').innerText()));
  await open(ar.page, 'hk/record/M7-H');
  await ar.page.getByLabel(/^Type: “This is where my business honestly is today/).fill(S.BASELINE);
  await ar.page.getByRole('button', { name: 'Freeze my baseline' }).click();
  step('The owner freezes the baseline in the browser by typing the declaration (L33)', /Froze your baseline/.test(await toast(ar.page, /Froze your baseline/))
    && (await aOwner('baselineView', {})).data.frozen?.npr === '6.6');
  S.ok(await aOwner('saveRecord', { recordId: 'M7-I', values: S.trustedPerson() }));
  await open(ar.page, 'hk/mission/M7');
  await ar.page.getByRole('button', { name: 'Add a correction note' }).click();
  await ar.page.getByLabel('The genuine error').fill('The freight slip of order 4613 was counted twice');
  await ar.page.getByLabel('The evidence').fill('Freight slip 44 is entered on two ledger pages');
  await ar.page.getByLabel('Its effect on the number').fill('Direct costs are a little high, so the number is a little low');
  await ar.page.getByRole('button', { name: 'Add the correction note' }).click();
  step('A correction note sits beside the frozen number; the number is not edited (L34)', /Added the correction note/.test(await toast(ar.page, /Added the correction note/))
    && (await aOwner('baselineView', {})).data.corrections.length === 1 && (await aOwner('getRecord', { recordId: 'M7-H' })).data.data.verified_npr === '6.6');
  await open(ar.page, 'hk/mission/M7');
  await ar.page.getByRole('button', { name: 'Submit Mission 7' }).click();
  step('The owner submits Mission 7 in the browser (P21)', /Submitted Mission 7/.test(await toast(ar.page, /Submitted Mission 7/)));
  const sub8 = (await hk(ashaTok, 'queue')).find(q => q.business.startsWith('Pillai Cartons') && q.missionId === 'M7');
  await open(c.page, 'hk/review/' + sub8.submissionId);
  step('The review shows the frozen baseline and its correction note', /My baseline[\s\S]*6\.6%[\s\S]*Note 1/.test(await c.page.locator('main').innerText()));
  step('The coach confirms Mission 7 in the browser (his fourteen checks, M7-J)', /Confirmed Mission 7/.test(await decide(c.page, sub8.submissionId)));
  const aHome = (await aOwner('home', {})).data;
  step('Mission 7 is Confirmed and Mission 8 opens (P22)', aHome.missions.find(m => m.missionId === 'M7').state === 'Confirmed' && aHome.missions.find(m => m.missionId === 'M8').state === 'Open');

  // 9. Mission 8, from part way to Confirmed: the presentations and the observation window (starting today) through the
  // API the screens use; a loop revised in the browser now that it is in use (L39), and a deviation logged there with its
  // date and time (L40); the rest through the API; submitted in the browser; the coach confirms there, and Mission 9 opens.
  const r8 = await session(rahul.id, WIDTHS[1]), rOwner = call(await tokenFor(rahul.id));
  S.ok(await rOwner('saveRecord', { recordId: 'M8-C', values: { presentations: ['L1', 'L2', 'L3'].map(code => S.presentation(code, today)) } }));
  S.ok(await rOwner('saveRecord', { recordId: 'M8-D', values: S.observationRules(today) }));
  await open(r8.page, 'hk/mission/M8');
  step('The mission shows the three loops and the days left in the window (L41)', /My loops[\s\S]*7 days left[\s\S]*L1: Setting the dispatch date/.test(await r8.page.locator('main').innerText()));
  await open(r8.page, 'hk/record/M8-B');
  await r8.page.getByRole('button', { name: 'Revise a loop' }).click();
  await r8.page.getByLabel('What changes').selectOption({ label: 'Loop L1: Correction: the time allowed (a number greater than 0)' });
  await r8.page.getByLabel('New value').fill('3');
  await r8.page.getByLabel('Why').fill('Two working hours was too short for the board to update');
  await saved(r8.page, 'reviseLoops', () => r8.page.getByRole('button', { name: 'Save the revision' }).click());
  const loops8 = (await rOwner('getRecord', { recordId: 'M8-B' })).data;
  step('The owner revises a loop in use in the browser: a new version with a dated reason (L39)', loops8.versionNo === 2 && loops8.rows.loops[0].data.correction_time_number === 3
    && /Two working hours/.test(loops8.rows.loops[0].data.revision_reason || ''));
  await open(r8.page, 'hk/record/M8-E');
  if (!(await r8.page.locator('form.formcard').count())) await r8.page.getByRole('button', { name: /^Add deviation/ }).click();
  const dev = r8.page.locator('form.formcard'), d0 = S.deviation(0, today);
  await dev.getByLabel('Which loop?').selectOption('L1');
  await dev.getByLabel(/^Date and time it happened/).fill(today + 'T09:30');
  await dev.getByLabel(/^What happened, as a plain fact/).fill(d0.what_happened);
  await dev.getByLabel(/^The time it actually took/).fill('1.5');
  await dev.getByLabel(/^Evidence attached/).fill(d0.evidence_refs);
  for (const [q, a] of [['Was the agreed standard broken?', 'Yes'], ['Who noticed it first?', 'Loop owner'], ['Was the agreed correction followed, in order?', 'Yes'],
    ['Was escalation required by my stated condition?', 'No'], ['Was it escalated?', 'No'], ['Was I involved?', 'No'], ['Did the correction actually solve the problem?', 'Yes']])
    await dev.getByRole('radiogroup', { name: q }).getByLabel(a, { exact: true }).check();
  await saved(r8.page, 'addRow', () => dev.getByRole('button', { name: /^Add/ }).click());
  const dv1 = (await rOwner('getRecord', { recordId: 'M8-E' })).data.rows.deviation_log[0]?.data;
  step('The owner logs a deviation in the browser against the revised version; it closes on time with its evidence (L40)', dv1?.lcr_version === 2 && dv1.closed === true
    && dv1.agreed_time === '3 working hours' && dv1.observed_at === today + 'T09:30:00+05:30');
  S.ok(await rOwner('addRow', { recordId: 'M8-E', table: 'deviation_log', values: S.deviation(1, today) }));
  S.ok(await rOwner('saveRecord', { recordId: 'M8-F', values: S.cycleSummary() }));
  S.ok(await rOwner('saveRecord', { recordId: 'M8-G', values: S.profileValues(today) }));
  S.ok(await rOwner('saveRecord', { recordId: 'M8-G', values: S.profileSummary() }));
  await open(r8.page, 'hk/mission/M8');
  await r8.page.getByRole('button', { name: 'Submit Mission 8' }).click();
  step('The owner submits Mission 8 in the browser (P23)', /Submitted Mission 8/.test(await toast(r8.page, /Submitted Mission 8/)));
  const sub9 = (await hk(bennyToken, 'queue')).find(q => q.business.startsWith('Nambiar Cold Storage') && q.missionId === 'M8');
  await open(bennyPage.page, 'hk/review/' + sub9.submissionId);
  step('The review shows each deviation beside its loop\'s version (L39)', /Each deviation beside its loop's version[\s\S]*DV1/.test(await bennyPage.page.locator('main').innerText()));
  step('The coach confirms Mission 8 in the browser (his thirteen checks, M8-H)', /Confirmed Mission 8/.test(await decide(bennyPage.page, sub9.submissionId)));
  const rHome = (await rOwner('home', {})).data;
  step('Mission 8 is Confirmed and Mission 9 opens (P24)', rHome.missions.find(m => m.missionId === 'M8').state === 'Confirmed' && rHome.missions.find(m => m.missionId === 'M9').state === 'Open');

  // 10. Mission 9, part way (owner 11): the sheet and card locked, the window running, and a dated note added in the
  // browser beside a locked number, which stays as it was (L45, L46).
  const k9 = await session(kavya.id, WIDTHS[0]), kOwner = call(await tokenFor(kavya.id));
  await open(k9.page, 'hk/mission/M9');
  step('The mission shows the initiative locked and the window\'s day (L45, S14)', /My initiative[\s\S]*(Day \d+ of 7|The window ended)[\s\S]*The sheet is locked/.test(await k9.page.locator('main').innerText()));
  await k9.page.getByRole('button', { name: 'Add a dated note' }).click();
  await k9.page.locator('#sn-k').selectOption('Health');
  await k9.page.locator('#sn-w').fill('The count includes rates for samples');
  await k9.page.locator('#sn-y').fill('Samples are not orders');
  await k9.page.getByRole('button', { name: 'Add the dated note' }).click();
  const health = (await kOwner('climbView', {})).data?.sheet.numbers.find(x => x.kind === 'Health');
  step('The owner adds a dated note to a locked number in the browser, and the number stays (L46)', /Added the dated note/.test(await toast(k9.page, /Added the dated note/)) && health?.notes.length === 1 && health.start === 6);
  await open(k9.page, 'hk/record/M9-D');
  step('The locked sheet offers no edit, only the note (L46)', /Locked before you began/.test(await k9.page.locator('main').innerText()) && !(await k9.page.getByRole('button', { name: 'Record a change' }).count()));

  // The flows meet refusals on purpose (the sign-in page's first question, the L5 lock, the L9 restart): the browser logs
  // their 401 and 409 answers. Anything else on the console is a problem.
  for (const x of [w, c, s, n, bennyPage, g, f, ni, dv, ar, r8, k9]) {
    const errors = x.page.errors.filter(e => !/status of (401|409)/.test(e));
    if (errors.length) problems.push('Console errors in a flow: ' + errors.join(' | '));
    await x.context.close();
  }
  console.log(steps.join('\n'));
}

await browser.close();
if (problems.length) { console.log('\nProblems:\n' + problems.join('\n')); process.exit(1); }
console.log('No problems.');
