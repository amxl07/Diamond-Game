// Runs every Diamond and Hackathon test again with the Postgres store instead of the in-memory one.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const tests = pkg => { const dir = fileURLToPath(new URL('../../../packages/' + pkg + '/test/', import.meta.url)); return readdirSync(dir).filter(f => f.endsWith('.test.js')).map(f => dir + f); };
const files = [...tests('core'), ...tests('hackathon')];
const env = Object.assign({}, process.env, { DIAMOND_TEST_STORE: new URL('./pg-test-store.js', import.meta.url).href });
process.exit(spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit', env }).status ?? 1);
