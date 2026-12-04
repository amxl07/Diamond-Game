// Local development store: MemoryStore plus a JSON file on disk, written atomically after each change.
import fs from 'node:fs';
import path from 'node:path';
import { MemoryStore } from '@diamond/core';

export class FileStore extends MemoryStore {
  constructor(file, tables) {
    super(null, tables);
    this.file = file;
    if (fs.existsSync(file)) this.load(JSON.parse(fs.readFileSync(file, 'utf8')));
    this.timer = null;
  }
  get empty() { return this.data.users.size === 0; }
  schedule() { clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 150); }
  flush() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.dump()));
    fs.renameSync(tmp, this.file);
  }
  async insert(t, row) { const r = await super.insert(t, row); this.schedule(); return r; }
  async update(t, id, patch) { const r = await super.update(t, id, patch); this.schedule(); return r; }
}
