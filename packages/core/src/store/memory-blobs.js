// File contents are kept apart from the rows that describe them (Vercel: Supabase Storage; local: disk; demo: memory).
// Only backend functions read them, and every read of a financial file is logged by the caller.
export class MemoryBlobs {
  constructor(seed) { this.m = new Map(Object.entries(seed || {})); }
  async put(id, base64) { this.m.set(id, base64); }
  async get(id) { return this.m.has(id) ? this.m.get(id) : null; }
  dump() { return Object.fromEntries(this.m); }
}
