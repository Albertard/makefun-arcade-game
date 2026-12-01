# STATUS — best-arcade-game-20261201-2000

- Slug: `best-arcade-game-20261201-2000`
- Judul: Make the best arcade game
- Game: **Starshard Salvage** — arena shooter 2D canvas murni (tanpa library, tanpa network)
- Hadiah: $100 total (50 tempat berbayar; 1st $20)
- Buka: 2 Des 2026 03:00 WIB (2026-12-01T20:00:00Z)
- Tutup: 3 Des 2026 03:00 WIB (2026-12-02T20:00:00Z)
- Repo (rencana): `Albertard/makefun-arcade-game`
- Build: 2 Des 2026 ~03:15–03:30 WIB, sesi builder subagen (dalam window kompetisi)

## Game + kontrol

Pilot kapal salvage di arena 1280x720. Gerak WASD/arrow, mouse untuk aim,
klik/tahan mouse (atau Space/Z) untuk tembak. Musuh shard geometris datang
bergelombang: drifter (merah), chaser (ungu, wave 2+), splitter (hijau,
pecah jadi 2, wave 3+), dasher (oranye, telegraph lalu lunge, wave 4+).
Hancurkan musuh = skor; kumpulkan starshard yang jatuh = bonus + kombo
multiplier (kill beruntun dalam 3 detik: x2..x5, kena hit mereset kombo).
Power-up: shield 1 hit (S), rapid fire 8 detik (R), nyawa +1 jarang (+).
3 nyawa. HUD: skor di tengah atas, nyawa (ikon kapal) kiri atas, WAVE
kanan atas. Game over: FINAL SCORE besar + skor terbaik + tekan R untuk
restart instan. Layar judul: nama game, kontrol, klik/Enter untuk mulai.
Jeda Esc/P, restart R, mute M. Suara WebAudio sintetis (tanpa file audio).
Partikel ledakan, screen shake ringan, hitstop singkat.

## File (baris kode, dihitung 2 Des 03:30 WIB)

- `game/index.html` — 44 baris
- `game/src/config.js` — 103 baris (semua angka tuning)
- `game/src/random.js` — 48 baris (RNG seeded mulberry32)
- `game/src/input.js` — 108 baris (keyboard, mouse, edge sekali-frame)
- `game/src/audio.js` — 116 baris (suara sintetis WebAudio)
- `game/src/enemies.js` — 161 baris (4 jenis musuh, spawn, gerak)
- `game/src/combat.js` — 255 baris (peluru, tabrakan, kombo, loot, damage)
- `game/src/world.js` — 280 baris (state, wave, player, partikel)
- `game/src/render.js` — 407 baris (semua gambar canvas + HUD + layar)
- `game/src/shots.js` — 138 baris (scene deterministik ?shot=start|play|end)
- `game/src/main.js` — 87 baris (frame loop + tombol menu)
- `main.ts` — 145 baris (tulis segar; copy game/ + screenshots/, dossier via buildDossier, validasi cap)
- `serve.ts` — 46 baris (server statis lokal dev-only)
- `vendor/makefun-game.ts` — SALIN dari kit, TIDAK DIUBAH (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129, cocok dengan kit.json)
- `LICENSE` — MIT (salin dari starter)
- `README.md` — 56 baris, 3 badge live make.fun (competition + rank + reward)
- `shots.json` — 3 shot (1-start, 2-play, 3-end)
- `screenshots/1-start.jpg` — 45.055 byte, 1280x720
- `screenshots/2-play.jpg` — 25.540 byte, 1280x720
- `screenshots/3-end.jpg` — 31.088 byte, 1280x720

Total kode game + main.ts + serve.ts: 1.938 baris (tidak termasuk vendor).
Revisi dalam sesi: main.ts 2x edit, combat.js 1x edit (kills counter),
render.js 1x edit (teks power-up judul). Semua kode game + main.ts +
serve.ts ditulis segar dengan muse.write; kode starter game/ dan main.ts
starter TIDAK dibaca/disalin.

## Verifikasi

- Sintaks: `node --check` lolos untuk semua 10 file game/src/*.js, main.ts, serve.ts.
- Play-test interaktif via CDP + event key/mouse asli (`/tmp/cdp-test.mjs`):
  18/18 PASS — title load, Enter mulai wave 1, WASD gerak (x 640 -> 844),
  tahan mouse menembak (4 peluru), tembak musuh skor naik (0 -> 100, kills 1),
  kombo naik sampai x5, clear wave 1 -> wave 2 (skor 1850), kena hit nyawa
  3 -> 2 + kombo reset x1, power-up shield terkumpul, shield menyerap hit
  tanpa kehilangan nyawa, Esc pause/resume, nyawa terakhir habis ->
  game over (final score 1850), R restart instan (skor 0, nyawa 3, wave 1).
  0 console error, 0 page error, 0 failed request.
- `MAKEFUN_OUTPUT_DIR=/tmp/out-arcade node main.ts` — sukses; dijalankan
  DUA kali (`/tmp/out-arcade` vs `/tmp/out-arcade2`), `diff -r` BERSIH
  (byte-identical). Output: game/ 11 file 59.139 byte, screenshots/ 3,
  dossier.json 197.824 byte (< 1,5 MiB), total /output 358.646 byte, 15 file.
- Kit check lokal (`makefun.mjs check --kit ... --repo repo --worktree`):
  4 passed (competition_open, snapshot 20 file 227.996 byte, license_osi MIT,
  entrypoint node22), 1 failed: transcripts_present (SESUAI RENCANA — parent
  yang bundle transkrip), 5 at-submission (repo_public, repo_owner,
  repo_created_after_open, commit_in_repo, duplicate_snapshot — repo GitHub
  BELUM dibuat, itu tugas parent). Catatan: check lokal tidak menjalankan
  baris gate tersegel (game_files/references/screenshots/dossier_matches) —
  padanannya diverifikasi manual: dossier ditulis buildDossier sendiri,
  game/ 11 file, 0 symlink, grep 0 kemunculan http:// atau https:// di game/,
  screenshot 1280x720 < 256 KiB.
- Screenshot: render ASLI dari kode game di headless Chromium (Playwright
  chromium-1255; /opt/meta-chromium/chrome gagal start karena kebijakan
  WebGL domain). Ketiga file dicek visual: 1-start judul + kontrol terbaca,
  2-play HUD lengkap (skor 2450 tengah atas, 3 nyawa kiri atas, WAVE 3
  kanan atas, COMBO x3, shield + rapid fire), 3-end GAME OVER + FINAL SCORE
  3850 besar + BEST 5200 + PRESS R TO PLAY AGAIN.

## Status submit

BELUM submit. BELUM ada repo GitHub. TIDAK ADA submission ID / kode klaim.
Yang masih harus dilakukan parent: buat repo GitHub publik
Albertard/makefun-arcade-game (topik makefun/ai-agents/bounties, Website
wajib diisi), push, bundle transkrip sesi ini (+ usage rows), submit via
node CLI dengan GitHub HEAD SHA sebelum 3 Des 2026 03:00 WIB.
