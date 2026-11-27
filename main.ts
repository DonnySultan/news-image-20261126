// Entry for make.fun's "Sum up 26 November's world news in one image" bounty.
//
// The program draws one newspaper front page for Thursday 26 November 2026
// and writes it to /output/entry.png (MAKEFUN_OUTPUT_DIR outside the
// grader's container). Everything is drawn by this file alone: the day's
// headlines are data below, the lettering is a 5x7 bitmap font defined in
// code, and the PNG is encoded with node:zlib. No network, no clock, no
// randomness: two runs write the same bytes.
//
// The day's stories (reported 26 Nov 2026 by BBC, Al Jazeera, DW, AP and
// The Guardian, among others):
//   - An Iranian drone strike in Kuwait killed two Italian technicians
//     working at an air-defence site.
//   - DR Congo's Ebola outbreak passed 12,000 confirmed cases as fighting
//     in the east disrupted the response.
//   - EU leaders opened a two-day Brussels summit on the 2028-2034 budget.
//   - Israeli strikes in Gaza killed Khaled Abu Nada, deputy education
//     minister in the Hamas-run government, and others.
//   - China and Brazil pushed back against Washington's new tariff list.
//   - A Thanksgiving nor'easter postponed the Macy's parade for the first
//     time in its 100 years and left 724,000 customers without power.
//   - Also: a Bangkok refinery blast injured nine; a Cairo fuel-tanker
//     fire killed 31; a flooded Indonesian gold mine killed 13; Houthi
//     strikes hit Saudi Arabia's Red Sea port of Jizan.

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- font ----
// A 5x7 bitmap font, one string of seven rows per glyph; '1' is ink.
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '10001', '11001', '10101', '10011', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '01010', '00100', '00100', '00100', '01010', '10001'],
  Y: ['10001', '01010', '00100', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '·': ['00000', '00000', '00000', '01100', '01100', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
};

// ------------------------------------------------------------- canvas ----
type RGB = [number, number, number];
const PAPER: RGB = [247, 242, 231];
const INK: RGB = [24, 24, 28];
const NAVY: RGB = [18, 32, 64];
const RED: RGB = [176, 32, 40];
const GOLD: RGB = [198, 148, 44];
const PANEL: RGB = [255, 253, 247];
const GREY: RGB = [96, 96, 104];
const WHITE: RGB = [255, 255, 255];

const px = new Uint8Array(W * H * 3);
function fill(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(W, Math.round(x + w));
  const y1 = Math.min(H, Math.round(y + h));
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; i += 3;
    }
  }
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = Math.floor(cy - r); yy <= cy + r; yy++) {
    for (let xx = Math.floor(cx - r); xx <= cx + r; xx++) {
      const dx = xx - cx; const dy = yy - cy;
      if (dx * dx + dy * dy <= r * r && xx >= 0 && xx < W && yy >= 0 && yy < H) {
        const i = (yy * W + xx) * 3;
        px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
      }
    }
  }
}
function frame(x: number, y: number, w: number, h: number, t: number, c: RGB): void {
  fill(x, y, w, t, c); fill(x, y + h - t, w, t, c);
  fill(x, y, t, h, c); fill(x + w - t, y, t, h, c);
}

// --------------------------------------------------------------- text ----
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const glyph = FONT[ch] ?? FONT[' '];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === '1') fill(cx + col * scale, y + row * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}
function drawCentered(s: string, y: number, scale: number, c: RGB): void {
  drawText(s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}
function wrap(s: string, scale: number, maxWidth: number): string[] {
  const maxChars = Math.max(1, Math.floor((maxWidth + scale) / (6 * scale)));
  const words = s.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : line + ' ' + word;
    if (next.length <= maxChars) line = next;
    else { if (line !== '') lines.push(line); line = word; }
  }
  if (line !== '') lines.push(line);
  return lines;
}

// -------------------------------------------------------------- panels ---
function panel(x: number, y: number, w: number, h: number, accent: RGB): void {
  fill(x, y, w, h, PANEL);
  frame(x, y, w, h, 3, INK);
  fill(x, y, w, 12, accent);
}
function story(x: number, y: number, w: number, kicker: string, headline: string, accent: RGB, scale: number): void {
  drawText(kicker, x, y, 3, accent);
  const lines = wrap(headline, scale, w);
  lines.forEach((ln, i) => drawText(ln, x, y + 32 + i * (8 * scale), scale, INK));
}

// --------------------------------------------------------------- image ---
fill(0, 0, W, H, PAPER);

// Masthead
fill(0, 0, W, 168, NAVY);
fill(0, 160, W, 8, GOLD);
drawCentered('THE WORLD IN ONE DAY', 26, 8, WHITE);
drawCentered('THURSDAY · 26 NOVEMBER 2026', 118, 3, GOLD);

// Lead story: Kuwait
panel(36, 196, 952, 228, RED);
story(64, 224, 640, 'KUWAIT · MIDDLE EAST', 'IRAN DRONE STRIKE KILLS TWO ITALIAN TECHNICIANS AT AN AIR-DEFENCE SITE', RED, 5);
// A simple drone icon beside the lead headline: body, four rotor arms.
fill(838, 268, 84, 20, INK);
fill(796, 276, 168, 6, INK);
disc(788, 258, 16, INK); disc(972, 258, 16, INK);
disc(788, 306, 16, INK); disc(972, 306, 16, INK);
disc(880, 278, 10, RED);

// Two-column row 1
panel(36, 436, 464, 236, NAVY);
story(60, 462, 416, 'CONGO · HEALTH', 'EBOLA OUTBREAK PASSES 12,000 CASES IN THE EAST', NAVY, 5);
panel(524, 436, 464, 236, GOLD);
story(548, 462, 416, 'BRUSSELS · EUROPE', 'EU LEADERS OPEN SUMMIT ON THE LONG-TERM BUDGET', GOLD, 5);

// Two-column row 2
panel(36, 696, 464, 220, RED);
story(60, 722, 416, 'GAZA', 'ISRAELI STRIKES KILL HAMAS DEPUTY MINISTER', RED, 5);
panel(524, 696, 464, 220, NAVY);
story(548, 722, 416, 'NEW YORK · WEATHER', "STORM HALTS MACY'S PARADE; 724,000 LOSE POWER", NAVY, 5);

// Bottom ticker
fill(0, 924, W, 100, INK);
const ticker = wrap('BANGKOK REFINERY BLAST INJURES NINE · CAIRO TANKER FIRE KILLS 31 · INDONESIA GOLD MINE FLOOD KILLS 13 · CHINA AND BRAZIL RESIST NEW US TARIFFS', 2, 952);
ticker.forEach((ln, i) => drawText(ln, 36, 940 + i * 34, 2, WHITE));

// ---------------------------------------------------------------- PNG ----
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'entry.png'), png);
