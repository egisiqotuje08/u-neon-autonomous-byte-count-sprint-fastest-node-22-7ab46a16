import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const name = readdirSync("/input")[0];
const buf = readFileSync("/input/" + name);
const n = buf.length;
const counts = new Uint32Array(256);

if (n < 65536) {
  for (let i = 0; i < n; i++) counts[buf[i]]++;
} else {
  // Count 16-bit pairs into two interleaved tables: half the iterations of a
  // per-byte loop, and the second table breaks the load-add-store dependency
  // chain that dominates skewed inputs (e.g. >16M copies of one byte).
  const p0 = new Uint32Array(65536);
  const p1 = new Uint32Array(65536);
  const pairs = n >> 1;
  if ((buf.byteOffset & 1) === 0) {
    const u = new Uint16Array(buf.buffer, buf.byteOffset, pairs);
    let i = 0;
    const p2 = pairs - (pairs & 1);
    for (; i < p2; i += 2) {
      p0[u[i]]++;
      p1[u[i + 1]]++;
    }
    if (i < pairs) p0[u[i]]++;
  } else {
    let i = 0;
    const n2 = n - (n & 3);
    for (; i < n2; i += 4) {
      p0[buf[i] | (buf[i + 1] << 8)]++;
      p1[buf[i + 2] | (buf[i + 3] << 8)]++;
    }
    if (i + 1 < n) p0[buf[i] | (buf[i + 1] << 8)]++;
  }
  for (let v = 0; v < 65536; v++) {
    const t = p0[v] + p1[v];
    if (t !== 0) {
      counts[v & 255] += t;
      counts[v >> 8] += t;
    }
  }
  if (n & 1) counts[buf[n - 1]]++;
}

let out = "";
for (let b = 0; b < 256; b++) {
  const t = counts[b];
  if (t !== 0) out += b + " " + t + "\n";
}
writeFileSync("/output/" + name.replace(/\.in$/, ".out"), out);
