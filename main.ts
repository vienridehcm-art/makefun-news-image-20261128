// "The World in One Day" — news-image-20261128 entry (Node 22, stdlib only).
//
// The finished picture, entry.png (1024x1024, under 1 MiB), was built offline
// from real reporting of Saturday 28 November 2026 and rendered to PNG in
// headless Chromium from hand-written HTML/CSS. This program copies that
// image to the grader's output directory, after confirming it is a whole
// PNG inside the competition's limits. It touches no network and writes the
// same bytes on every run, so both grading runs produce an identical file.
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const BYTE_LIMIT = 1048576;
const SIDE_LIMIT = 1024;

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, 'entry.png');
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const outputPath = join(outputDir, 'entry.png');

const image = readFileSync(sourcePath);

if (!image.subarray(0, 8).equals(PNG_MAGIC)) {
  throw new Error('entry.png does not start with the PNG signature');
}
if (image.length > BYTE_LIMIT) {
  throw new Error(`entry.png is ${image.length} bytes, past the 1 MiB limit`);
}
if (image.toString('ascii', 12, 16) !== 'IHDR') {
  throw new Error('entry.png has no IHDR chunk');
}
const width = image.readUInt32BE(16);
const height = image.readUInt32BE(20);
if (width > SIDE_LIMIT || height > SIDE_LIMIT) {
  throw new Error(`entry.png is ${width}x${height}, past the 1024x1024 limit`);
}
// The file must end with a proper IEND chunk: a zero-length chunk whose
// type is "IEND" and whose CRC is the fixed CRC32 of "IEND" (0xAE426082).
// Anything after it is trailing garbage, and anything else in its place
// means the PNG is truncated or corrupt.
const IEND_CRC = 0xae426082;
if (image.length < 12) {
  throw new Error('entry.png is too short to hold an IEND chunk');
}
const tail = image.subarray(image.length - 12);
if (
  tail.readUInt32BE(0) !== 0 ||
  tail.toString('ascii', 4, 8) !== 'IEND' ||
  tail.readUInt32BE(8) !== IEND_CRC
) {
  throw new Error('entry.png does not end with a proper IEND chunk');
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(outputPath, image);
console.log(`wrote ${outputPath} (${width}x${height}, ${image.length} bytes)`);
