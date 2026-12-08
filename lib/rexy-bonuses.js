// ============================================================
// Rexy Bonuses — hidden-bonus finds on the global board (ES module)
// For games with secrets to discover (Pea Shooter). Needs
// leaderboard/migration-bonuses.sql applied to the Supabase project.
//
//   import * as Rexy from './rexy-leaderboard.js';
//   import * as Bonus from './rexy-bonuses.js';
//   Bonus.use(await Rexy.init());                     // share the one Supabase client
//   const r = await Rexy.submitScore(id, control, score, { playerName });
//   const b = await Bonus.recordBonuses(r.id, ['stool', 'electric']);
//   // b = { found: [...new to this player], first: [...first player ever] }, or null
//
// Every call returns null (rather than throwing) when the database hasn't had
// the migration yet, so a game can call these before it goes in.
// ============================================================
let sb = null;
export function use(client) { sb = client; }
const need = () => { if (!sb) throw new Error('Call Bonus.use(await Rexy.init()) first.'); return sb; };
const missing = (e) => e && (e.code === 'PGRST202' || e.code === '42883' || /could not find the function/i.test(e.message || ''));

async function call(fn, args) {
  const { data, error } = await need().rpc(fn, args);
  if (error) { if (missing(error)) return null; throw error; }
  return data;
}

// the bonuses found in the run that was just posted (submitScore's r.id)
export async function recordBonuses(scoreId, bonusIds) {
  if (!scoreId || !bonusIds || !bonusIds.length) return { found: [], first: [] };
  return call('record_bonuses', { p_score_id: scoreId, p_bonuses: [...bonusIds] });
}

// per player on one level: Map "userId|display name" -> { found, firsts }
// valid = the level's current bonus ids (games.json "bonuses"), so retired ones stop counting
export async function getBonusBoard(gameId, valid = null) {
  const rows = await call('get_bonus_board', { p_game_id: gameId, p_valid: valid && valid.length ? valid : null });
  if (!rows) return null;
  return new Map(rows.map((r) => [playerKey(r.user_id, r.display_name), { found: r.found, firsts: r.firsts }]));
}
export const playerKey = (userId, name) => userId + '|' + String(name || '').trim().toLowerCase();

// which bonuses anyone has found: { gameId: Set(bonusIds) }
export async function getFoundBonuses(gameIds) {
  if (!gameIds.length) return {};
  const rows = await call('get_found_bonuses', { p_game_ids: gameIds });
  if (!rows) return null;
  const out = {};
  for (const r of rows) (out[r.game_id] ||= new Set()).add(r.bonus_id);
  return out;
}

// ---------- collectable parts (Pea Shooter's new gun: 6 parts, kept by the account) ----------
// the part numbers this account has collected, or null (signed out / not set up yet)
export async function getMyParts(game = 'pea-shooter') {
  const rows = await call('get_my_parts', { p_game: game });
  return rows ? rows.map((r) => (typeof r === 'number' ? r : r.get_my_parts ?? r.part)) : null;
}
// { new: true } the first time this account collects that part
export async function recordPart(part, levelId = null, game = 'pea-shooter') {
  return call('record_part', { p_game: game, p_part: part, p_level_id: levelId });
}
