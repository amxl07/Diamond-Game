// settings.js and docs/hackathon/DECISIONS.md must say the same thing: every setting key in the register exists,
// with the same default, decision ID and status, and no setting exists that the register does not list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SETTINGS, setting } from '../src/config/settings.js';
import { HK_TABLES } from '../src/index.js';
import { MemoryStore, TABLES } from '@diamond/core';

const value = js => Function(`return (${js})`)(); // the register writes defaults as JavaScript literals

function registerSettings() {
  const md = readFileSync(new URL('../../../docs/hackathon/DECISIONS.md', import.meta.url), 'utf8');
  const out = [];
  for (const line of md.split(/\r?\n/)) {
    const cells = line.split('|').slice(1, -1).map(c => c.trim());
    if (cells.length !== 5) continue; // ID | Question | Default | Setting key | Status
    const [id, , , keyCell, status] = cells;
    const code = keyCell.match(/^`(.+)`$/)?.[1];
    if (!code) continue; // 'built in', 'none', 'n/a' and the header row
    const nested = code.match(/^(\w+)\.(\{.*\})$/); // standby.{missions:[...], days:7, perMission:1}
    if (nested) for (const [k, v] of Object.entries(value(nested[2]))) out.push({ key: `${nested[1]}.${k}`, v, id, status });
    else { const [, key, v] = code.match(/^([\w.]+)(?::\s*(.+))?$/); out.push({ key, v: v === undefined ? undefined : value(v), id, status }); }
  }
  return out;
}

test('Every setting in DECISIONS.md exists in settings.js with the same default, decision and status', () => {
  const listed = registerSettings();
  assert.ok(listed.length >= 20);
  for (const { key, v, id, status } of listed) {
    assert.ok(key in SETTINGS, `${key} (${id}) is missing from settings.js`);
    assert.equal(SETTINGS[key].decision, id, key);
    assert.equal(SETTINGS[key].status, status, key);
    if (v !== undefined) assert.deepEqual(setting(key), v, key);
  }
  assert.deepEqual(Object.keys(SETTINGS).sort(), listed.map(s => s.key).sort(), 'settings.js has a key DECISIONS.md does not list');
});

test('An unknown setting is refused', () => {
  assert.throws(() => setting('resubmission.windowDay'), /Unknown setting/);
});

test('HK_TABLES extend the shared store; Diamond keeps its own table list', async () => {
  assert.ok(HK_TABLES.every(t => t.startsWith('hk_') && !TABLES.includes(t)));
  const store = new MemoryStore(null, [...TABLES, ...HK_TABLES]);
  const row = await store.insert('hk_records', { ownerId: 'o1', recordId: 'M1-A' });
  assert.equal((await store.get('hk_records', row.id)).recordId, 'M1-A');
  assert.equal(store.dump().hk_records.length, 1);
  await assert.rejects(new MemoryStore().insert('hk_records', {}), /Unknown table hk_records/);
});
