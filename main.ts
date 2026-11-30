// news-image-20261129: one image summing up Sunday 29 November 2026's world news.
// The program copies the front-page image shipped beside it to /output/entry.png.
// Lead story: Spain's general election — PP 132 seats, Vox 52, a 186-seat right
// majority on the highest turnout since 1982. Also in the image: Ukraine strikes,
// the El Nino floods in Ecuador and Peru, Uganda's mRNA Ebola trial, Norse
// Atlantic's bankruptcy filing, and Pakistan's troop deployment to Saudi Arabia.
// Run locally with: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MAX_BYTES = 1048576;
const MAX_SIDE = 1024;

const src = new URL('./entry.png', import.meta.url);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });

const size = statSync(src).size;
if (size > MAX_BYTES) {
  console.error(`entry.png is ${size} bytes, over the ${MAX_BYTES} byte cap`);
  process.exit(1);
}

const head = readFileSync(src);
// The shipped file is a JPEG: SOI marker, then the first frame header carries the size.
if (head[0] !== 0xff || head[1] !== 0xd8) {
  console.error('entry.png is not a JPEG (expected FF D8 start)');
  process.exit(1);
}
const dims = jpegSize(head);
if (!dims) {
  console.error('could not read entry.png dimensions');
  process.exit(1);
}
if (dims.width > MAX_SIDE || dims.height > MAX_SIDE) {
  console.error(`entry.png is ${dims.width}x${dims.height}, over the ${MAX_SIDE}x${MAX_SIDE} cap`);
  process.exit(1);
}

copyFileSync(src, join(outDir, 'entry.png'));
console.error(`copied entry.png (${size} bytes, ${dims.width}x${dims.height})`);

// Walk the JPEG segments to the first frame header (SOF) and read its dimensions.
function jpegSize(b: Buffer): { width: number; height: number } | null {
  let at = 2;
  while (at + 9 <= b.length && b[at] === 0xff) {
    const marker = b[at + 1]!;
    if (marker === 0xff) {
      at += 1;
    } else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      at += 2;
    } else if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: (b[at + 5]! << 8) | b[at + 6]!, width: (b[at + 7]! << 8) | b[at + 8]! };
    } else if (marker === 0xd9 || marker === 0xda) {
      return null;
    } else {
      at += 2 + ((b[at + 2]! << 8) | b[at + 3]!);
    }
  }
  return null;
}
