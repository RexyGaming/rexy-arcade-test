// Builds "Rexy Arcade Offline": the arcade with its 6 Rexy Racer levels and Pea Shooter's 3 levels, playable with no internet.
//   node build-offline-arcade.js <out-folder>
// Leaves the real Rexy Arcade folder untouched. Online-only parts (global leaderboards, sign-in) say they're offline.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ARC = 'C:/Dev/Sandbox/Rexy Arcade', PEA_BUNDLE = 'C:/Dev/Sandbox/Pea Shooter/bundle/build-web.js', HERE = __dirname;
const out = path.resolve(process.argv[2]);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const cp = (rel, to = rel) => fs.cpSync(path.join(ARC, rel), path.join(out, to), { recursive: true });

// the arcade page and its parts
for (const f of ['index.html', 'arcade.js', 'arcade.css', 'red1.png', 'red2.png', 'red3.png', 'red4.png']) if (fs.existsSync(path.join(ARC, f))) cp(f);
for (const d of ['art', 'resources', 'vo']) cp(d);
fs.mkdirSync(path.join(out, 'lib'));
for (const f of ['rexy-leaderboard.js', 'config.js', 'rexy-theme.css']) cp('lib/' + f);
cp('games/racer');

// Pea Shooter: the offline bundle step (local three.js, cannon-es and font)
execFileSync('node', [PEA_BUNDLE, path.join(out, 'games', 'pea-shooter')], { env: { ...process.env, GAME_DIR: path.join(ARC, 'games', 'pea-shooter') }, stdio: 'inherit' });
const peaFonts = '../pea-shooter/vendor/fonts/fonts.css';

// Rexy Racer: its Fredoka font from Pea Shooter's local copy
const edit = (rel, fn) => { const f = path.join(out, rel), a = fs.readFileSync(f, 'utf8'), b = fn(a); if (a === b) throw new Error('nothing changed in ' + rel); fs.writeFileSync(f, b); };
edit('games/racer/index.html', s => s.replace(/<link rel="preconnect"[^>]*>\r?\n?/g, '').replace('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap', peaFonts));
// arcade theme: Inter / JetBrains Mono come from Google Fonts; offline the browser's own fonts stand in
edit('lib/rexy-theme.css', s => s.replace(/@import url\('https:\/\/fonts\.googleapis\.com[^)]*\);?\r?\n?/, ''));
// leaderboards: the database library is online-only, so a stand-in that says so (the arcade already copes with
// "Backend unavailable", and the racer keeps its own local best times)
edit('lib/rexy-leaderboard.js', s => s.replace('import { createClient } from "https://esm.sh/@supabase/supabase-js@2";', 'import { createClient } from "./offline-backend.js";'));
fs.writeFileSync(path.join(out, 'lib', 'offline-backend.js'),
  '// Offline copy: the global leaderboards and sign-in need the internet.\n' +
  'export function createClient() { throw new Error("This is the offline Rexy Arcade: global leaderboards and sign-in need the internet. Every game plays as normal."); }\n');

// games list: the 6 racer levels, plus a card for each Pea Shooter level
const games = JSON.parse(fs.readFileSync(path.join(ARC, 'games.json'), 'utf8')).filter(g => !/^pea-shooter/.test(g.id));
const pea = [
  ['kitchen', 'Monday Morning', 'Knock everything off the kitchen worktops before Mum gets back.', ''],
  ['ruby', "Ruby's Room", "Dolls, kittens, a doll's house full of frozen peas and a teddy bears' picnic.", '?level=ruby'],
  ['bedroom', "Kevin's Bedroom", 'A neon Rexy Arcade sign, a guitar on the wall and a fish bowl waiting for a trophy.', '?level=bedroom'],
];
for (const [id, name, desc, q] of pea) {
  fs.copyFileSync(path.join(HERE, `pea-${id}.png`), path.join(out, 'art', `pea-shooter-${id}.png`));
  games.push({ id: 'pea-shooter-' + id, title: 'Pea Shooter — ' + name, description: desc, thumb: `art/pea-shooter-${id}.png`,
    url: 'games/pea-shooter/index.html' + q, inputs: ['rexy_wheels', 'mouse'], score: { type: 'points' }, status: 'live' });
}
fs.writeFileSync(path.join(out, 'games.json'), JSON.stringify(games, null, 2));

// nothing left that loads from the internet (links to rexygaming.com in the credits are fine)
const bad = [];
const scan = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name);
  if (e.isDirectory()) scan(p); else if (/\.(html|js|css|json)$/.test(e.name)) { const m = fs.readFileSync(p, 'utf8').match(/https:\/\/(esm\.sh|cdn\.jsdelivr\.net|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)[^"' )]*/); if (m) bad.push(path.relative(out, p) + ': ' + m[0]); } } };
scan(out);
if (bad.length) { console.log('STILL ONLINE:\n' + bad.join('\n')); }

// the launcher: a tiny web server built into Windows (PowerShell), so nothing has to be installed
fs.copyFileSync(path.join(HERE, 'serve.ps1'), path.join(out, 'serve.ps1'));
fs.writeFileSync(path.join(out, 'Play Rexy Arcade.bat'), '@echo off\r\ntitle Rexy Arcade (close this window to stop)\r\npowershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"\r\n');
fs.copyFileSync(path.join(HERE, 'OFFLINE-README.txt'), path.join(out, 'READ ME.txt'));
console.log('offline arcade ready:', out, '·', games.length, 'games');
