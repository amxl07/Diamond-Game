// Bundles the API and the core rules into one CommonJS file for the Catalyst Advanced I/O function.
// express and zcatalyst-sdk-node stay external: they are installed in functions/diamond_api/node_modules.
import { build } from 'esbuild';
await build({
  entryPoints: ['src/catalyst.js'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  outfile: '../../functions/diamond_api/dist/app.cjs',
  external: ['express', 'zcatalyst-sdk-node'],
  footer: { js: 'module.exports = module.exports.default || module.exports;' },
  logLevel: 'info'
});
