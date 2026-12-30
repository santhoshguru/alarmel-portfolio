// Build-time transform: public/portfolio.csv -> src/tracks.json
// Reads the CSV, drops rows where Display=no, resolves MP3 durations, sorts by Order,
// measures how loud each recording is, and emits the JSON that the React app imports. Exits non-zero on any missing file
// or malformed row so that broken data never reaches production.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'csv-parse/sync';
import { parseFile as parseAudioFile } from 'music-metadata';
import { MPEGDecoder } from 'mpg123-decoder';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CSV_PATH = resolve(ROOT, 'public/portfolio.csv');
const AUDIO_DIR = resolve(ROOT, 'public/audio');
const OUT_PATH = resolve(ROOT, 'src/tracks.json');
const WEAVE_PATH = resolve(ROOT, 'src/weave.json'); // 120 values per recording: the saree patterns and waveforms
const VOICE_PATH = resolve(ROOT, 'src/voice.json'); // 8 values a second: moves the shuttle while playing

function isYes(v) {
  if (v == null) return true;
  const s = String(v).trim().toLowerCase();
  if (s === '') return true;
  return s === 'yes' || s === 'true' || s === 'y' || s === '1';
}

function formatDuration(seconds) {
  if (!seconds || !Number.isFinite(seconds)) return '';
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Cheap deterministic hash so the decorative waveform looks unique per file.
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 1_000_000;
}

const digit = (x) => Math.min(35, Math.floor(35 * Math.min(1, x))).toString(36);
const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);

// Loudness of an MP3, scaled so the loudest speech is about 1. One base-36 digit per value.
async function measure(buffer) {
  const decoder = new MPEGDecoder();
  await decoder.ready;
  const { channelData: [pcm], sampleRate } = decoder.decode(new Uint8Array(buffer));
  decoder.free();
  const size = Math.floor(sampleRate / 8), loud = [];
  for (let i = 0; i + size <= pcm.length; i += size) {
    let sum = 0;
    for (let k = i; k < i + size; k += 4) sum += pcm[k] * pcm[k];
    loud.push(Math.sqrt(sum / (size / 4)));
  }
  if (!loud.length) throw new Error('no sound found');
  const top = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.97)] || 1;
  const picks = Array.from({ length: 120 }, (_, k) => {
    const a = Math.floor((k * loud.length) / 120), b = Math.max(a + 1, Math.floor(((k + 1) * loud.length) / 120));
    return mean(loud.slice(a, b)) / top;
  });
  return { picks: picks.map(digit).join(''), voice: loud.map(x => digit(x / top)).join('') };
}

const readJson = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {});

async function main() {
  if (!existsSync(CSV_PATH)) {
    console.error(`[build-manifest] CSV not found at ${CSV_PATH}`);
    process.exit(1);
  }

  const csvRaw = readFileSync(CSV_PATH, 'utf8');
  const rows = parse(csvRaw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
  });

  const errors = [];
  const kept = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2; // +1 for header, +1 for 1-indexed
    const filename = row.Filename;

    if (!filename) {
      errors.push(`row ${rowNum}: missing Filename`);
      continue;
    }
    if (!isYes(row.Display)) continue;

    const audioPath = resolve(AUDIO_DIR, filename);
    if (!existsSync(audioPath)) {
      errors.push(`row ${rowNum}: file not found in public/audio/: ${filename}`);
      continue;
    }

    const orderRaw = String(row.Order ?? '').trim();
    const order = orderRaw === '' ? null : Number(orderRaw);
    if (orderRaw !== '' && !Number.isFinite(order)) {
      errors.push(`row ${rowNum}: Order must be a number or blank, got "${orderRaw}"`);
      continue;
    }

    kept.push({
      _csvIndex: i,
      _order: order,
      row,
      audioPath,
      filename,
    });
  }

  if (errors.length) {
    console.error('[build-manifest] CSV errors:');
    for (const e of errors) console.error('  - ' + e);
    process.exit(1);
  }

  // Ordered rows first (ascending), then unordered in CSV row order.
  kept.sort((a, b) => {
    const ao = a._order, bo = b._order;
    if (ao != null && bo != null) return ao - bo;
    if (ao != null) return -1;
    if (bo != null) return 1;
    return a._csvIndex - b._csvIndex;
  });

  // Only new or replaced recordings are measured; the rest are reused.
  const oldWeave = readJson(WEAVE_PATH), oldVoice = readJson(VOICE_PATH), weave = {}, voice = {};
  let measured = 0;

  const tracks = [];
  for (const entry of kept) {
    const { row, audioPath, filename } = entry;
    let durationSec = 0;
    try {
      const meta = await parseAudioFile(audioPath, { duration: true });
      durationSec = meta.format.duration || 0;
    } catch (err) {
      console.error(`[build-manifest] could not read duration for ${filename}: ${err.message}`);
      process.exit(1);
    }

    const id = filename.replace(/\.[^.]+$/, '');
    // Compare contents, not size: many recordings are cut to the same length and size.
    const mp3 = readFileSync(audioPath);
    const hash = createHash('sha1').update(mp3).digest('hex').slice(0, 12);
    if (oldWeave[id]?.hash === hash && oldVoice[id]) {
      weave[id] = oldWeave[id];
      voice[id] = oldVoice[id];
    } else {
      try {
        const m = await measure(mp3);
        weave[id] = { hash, picks: m.picks };
        voice[id] = m.voice;
        measured++;
      } catch (err) {
        console.error(`[build-manifest] could not read the sound in ${filename}: ${err.message}`);
        process.exit(1);
      }
    }
    tracks.push({
      id,
      filename,
      audioUrl: `audio/${filename}`,
      title: row.Title || id,
      category: row.Category || 'Uncategorized',
      description: row.Description || '',
      duration: formatDuration(durationSec),
      seed: hashString(filename),
    });
  }

  const lines = (o) => '{\n' + Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n';
  writeFileSync(WEAVE_PATH, lines(weave), 'utf8');
  writeFileSync(VOICE_PATH, lines(voice), 'utf8');
  writeFileSync(OUT_PATH, JSON.stringify(tracks, null, 2) + '\n', 'utf8');
  console.log(`[build-manifest] wrote ${tracks.length} tracks to src/tracks.json (${measured} newly measured)`);
}

main().catch((err) => {
  console.error('[build-manifest] fatal:', err);
  process.exit(1);
});
