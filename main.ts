// Boost make.fun's newest posts on X — entry program (Node 22, standard library only).
//
// The entry is the posts themselves: four quotes of @makefunai pool posts, all from
// @Yyzerag2qi, each carrying make.fun or @makefunai and play code
// makefun-macaw-pelican-globe. The house reads POSTS.json from the repository
// and the posts' reposts, quotes and likes from X; nothing this program writes
// is scored. All it has to do is copy POSTS.json from the repository root to
// /output/POSTS.json and exit 0, writing the same bytes on every run. The list
// it copies names four posts (the most this entry hands in); the address
// shape is checked here so a typo fails loudly instead of reaching the gate,
// and so are repeats (the house counts a post named twice as one) and mixed
// accounts (the gate refuses any post not by the first post's account).
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const source = join(BOT_DIR, 'POSTS.json');
const target = join(OUTPUT_DIR, 'POSTS.json');

mkdirSync(OUTPUT_DIR, { recursive: true });

let payload: Buffer;
try {
  payload = readFileSync(source);
} catch (err) {
  console.error(`POSTS.json could not be read from ${source}: ${(err as Error).message}`);
  process.exit(1);
}

// The list must parse as {"posts": [...]} with 1 to 4 X post addresses.
// Refuse to write anything else, so a bad file fails loudly here instead of
// silently handing the gate an empty or malformed list.
let parsed: unknown;
try {
  parsed = JSON.parse(payload.toString('utf8'));
} catch (err) {
  console.error(`POSTS.json is not valid JSON: ${(err as Error).message}`);
  process.exit(1);
}

const posts = (parsed as { posts?: unknown } | null)?.posts;
if (
  typeof parsed !== 'object' ||
  parsed === null ||
  !Array.isArray(posts) ||
  posts.length < 1 ||
  posts.length > 4 ||
  posts.some((p) => typeof p !== 'string' || !/^https:\/\/(www\.|mobile\.)?(x|twitter)\.com\/[^/]+\/status\/\d+$/.test(p))
) {
  console.error('POSTS.json must hold {"posts": [...]} with 1 to 4 X post addresses');
  process.exit(1);
}

// The house reads a post named twice, in any spelling of its address, as
// one post, so a list that repeats an address hands in fewer posts than it
// claims. Refuse a repeat here instead of silently entering a shorter list.
const statusIds = posts.map((p) => (p as string).match(/\/status\/(\d+)$/)![1]);
if (new Set(statusIds).size !== statusIds.length) {
  console.error('POSTS.json names the same post more than once');
  process.exit(1);
}

// The gate refuses any post not by the same X account as the first, so
// every address in the list must carry the same handle (X handles are
// case-insensitive, so compare them lowered).
const handles = posts.map((p) => (p as string).match(/\.com\/([^/]+)\/status\//)![1].toLowerCase());
if (new Set(handles).size !== 1) {
  console.error('POSTS.json must name posts from a single X account');
  process.exit(1);
}

writeFileSync(target, payload);

// Read the output back and compare it byte for byte with the source:
// a short or corrupted write must fail loudly here instead of handing
// the gate a file that differs from the repository's POSTS.json.
const written = readFileSync(target);
if (!written.equals(payload)) {
  console.error('POSTS.json written to output does not match the source bytes');
  process.exit(1);
}

// Pin the output file's permissions so the gate reads it the same way
// on every run, regardless of the caller's umask.
chmodSync(target, 0o644);
