import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const [checkout, mode] = process.argv.slice(2);
if (!checkout || (mode && mode !== "--check"))
  throw Error("Use: node frontend/scripts/sync-hgw.mjs /path/to/sites-checkout [--check]");

for (const name of ["hgw.ts", "units.ts", "hgw-guide.ts"]) {
  const source = await readFile(resolve(checkout, "src/domain", name));
  const target = new URL("../src/seximal/hgw/" + name, import.meta.url);
  if (mode === "--check") {
    const current = await readFile(target);
    if (!source.equals(current)) throw Error(name + " differs from the Sites standard.");
  } else await writeFile(target, source);
}
