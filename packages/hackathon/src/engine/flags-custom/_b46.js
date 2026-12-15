// Shared by the Bonus 4 to 6 modules: a hint in the flags' shape, and the worksheets' small tests.
export const str = x => String(x ?? '').trim();
export const isInt = x => /^\d+$/.test(str(x));
export const lines = t => str(t).split(/\n+/).map(x => x.trim()).filter(Boolean);
export const hinter = out => (table, row, field, key, message) => { if (message) out.push({ field, ...(table ? { table, row } : {}), key, message }); };
