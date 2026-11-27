// File contents. Rows in the `files` table describe a file; the bytes live here, keyed by the file id.
import fs from 'node:fs';
import path from 'node:path';

export class LocalBlobs {
  constructor(dir) { this.dir = dir; fs.mkdirSync(dir, { recursive: true }); }
  p(id) { if (!/^[\w-]+$/.test(id)) throw new Error('Bad file id'); return path.join(this.dir, id); }
  async put(id, base64) { fs.writeFileSync(this.p(id), Buffer.from(base64, 'base64')); }
  async get(id) { const f = this.p(id); return fs.existsSync(f) ? fs.readFileSync(f).toString('base64') : null; }
}

// Catalyst Stratus: one private bucket. Objects are read only by backend functions (no public URLs),
// so every read goes through openFile and is logged. VERIFY ON CATALYST: bucket name and that getObject
// returns a readable stream in your SDK version.
export class StratusBlobs {
  constructor(catalystApp, bucketName) { this.bucket = catalystApp.stratus().bucket(bucketName); }
  async put(id, base64) { await this.bucket.putObject('files/' + id, Buffer.from(base64, 'base64')); }
  async get(id) {
    const stream = await this.bucket.getObject('files/' + id);
    const chunks = [];
    for await (const c of stream) chunks.push(Buffer.from(c));
    return Buffer.concat(chunks).toString('base64');
  }
}
