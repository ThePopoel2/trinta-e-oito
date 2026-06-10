// Generate Founders Pass license keys for the Lemon Squeezy product.
// Run: node pipeline/genkeys.mjs 50  (prints N keys, one per line)
// SALT must stay in sync with src/lib/license.ts.

const SALT = "trinta-38-0-founders-v1";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const checksum = (body) => fnv1a(body + SALT).toString(16).padStart(8, "0").slice(0, 4).toUpperCase();
const block = () => Array.from({ length: 5 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

const n = Number(process.argv[2] || 20);
for (let i = 0; i < n; i++) {
  const body = `${block()}-${block()}`;
  console.log(`38-${body}-${checksum(body)}`);
}
