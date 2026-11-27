// File contents. Rows in the `files` table describe a file; the bytes live here, keyed by the file id.
import fs from 'node:fs';
import path from 'node:path';

const checkId = id => { if (!/^[\w-]+$/.test(id)) throw new Error('Bad file id'); return id; };

// Local development: a folder on disk.
export class LocalBlobs {
  constructor(dir) { this.dir = dir; fs.mkdirSync(dir, { recursive: true }); }
  p(id) { return path.join(this.dir, checkId(id)); }
  async put(id, base64) { fs.writeFileSync(this.p(id), Buffer.from(base64, 'base64')); }
  async get(id) { const f = this.p(id); return fs.existsSync(f) ? fs.readFileSync(f).toString('base64') : null; }
}

// Vercel: one private Supabase Storage bucket, reached only from the server with the secret key. Files never
// get public URLs, so every read goes through openFile, which checks access and logs the view.
export class SupabaseBlobs {
  constructor({ url, key, bucket }) {
    if (!url || !key) throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY.');
    this.base = url.replace(/\/$/, '') + '/storage/v1/object/' + bucket + '/files/';
    this.headers = { apikey: key, authorization: 'Bearer ' + key };
  }
  async put(id, base64) {
    const res = await fetch(this.base + checkId(id), { method: 'POST', headers: Object.assign({ 'content-type': 'application/octet-stream' }, this.headers), body: Buffer.from(base64, 'base64') });
    if (!res.ok) throw new Error('File storage refused the upload (' + res.status + '): ' + (await res.text()));
  }
  async get(id) {
    const res = await fetch(this.base + checkId(id), { headers: this.headers });
    if (!res.ok) throw new Error('File storage could not return the file (' + res.status + '): ' + (await res.text()));
    return Buffer.from(await res.arrayBuffer()).toString('base64');
  }
}
