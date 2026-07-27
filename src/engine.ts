export type Surface = 'Clay' | 'Hard' | 'Grass';
export type Tactic = 'serve' | 'baseline' | 'drop';
export type StaffKey = 'coach' | 'physio' | 'psychologist';
export type Round = 'R1' | 'R2' | 'R3' | 'QF' | 'SF' | 'F' | 'W';

export interface Tournament { id: string; name: string; category: string; surface: Surface; difficulty: number; cost: number; cutoff: number; rounds: number; championPoints: number; championPrize: number; }
export interface PointEntry { week: number; season: number; points: number; tournament: string; }
export interface Injury { name: string; weeks: number; }
export interface Staff { coach: boolean; physio: boolean; psychologist: boolean; }
export interface Analytics { tournaments: number; wins: number; losses: number; upsets: number; injuries: number; tactic: Record<Tactic, number>; }
export interface CareerState {
  version: 2; seed: number; name: string; country: string; age: number; week: number; season: number; retired: boolean;
  money: number; reputation: number; physical: number; confidence: number; power: number; consistency: number; serve: number; mentality: number;
  staff: Staff; entries: PointEntry[]; points: number; rank: number; peakRank: number; titles: number; wins: number; losses: number;
  injury: Injury | null; history: string[]; analytics: Analytics; lastRankingChange: number;
}
export interface TournamentResult { tournament: Tournament; round: Round; points: number; prize: number; matchWins: number; probability: number; rankingChange: number; champion: boolean; }

export const STAFF_COST: Record<StaffKey, number> = { coach: 5000, physio: 3500, psychologist: 2500 };
const rounds: Round[] = ['R1', 'R2', 'R3', 'QF', 'SF', 'F', 'W'];
const pointTable: Record<number, number[]> = { 15: [0, 1, 2, 4, 8, 10, 15], 75: [0, 4, 8, 16, 30, 50, 75], 250: [0, 12, 25, 50, 100, 165, 250], 500: [0, 25, 50, 100, 200, 330, 500], 1000: [10, 30, 50, 100, 200, 400, 1000], 2000: [10, 45, 90, 180, 360, 1200, 2000] };
const prizeShare = [0.006, 0.012, 0.025, 0.05, 0.12, 0.58, 1];

export const TOURNAMENTS: Tournament[] = [
  { id: 'm15', name: 'ITF M15 Valencia', category: 'ITF World Tour', surface: 'Clay', difficulty: 50, cost: 650, cutoff: 900, rounds: 5, championPoints: 15, championPrize: 2200 },
  { id: 'ch75', name: 'Challenger de Madrid', category: 'ATP Challenger 75', surface: 'Hard', difficulty: 64, cost: 1800, cutoff: 430, rounds: 5, championPoints: 75, championPrize: 11200 },
  { id: 'atp250', name: 'ATP 250 Estoril', category: 'ATP 250', surface: 'Clay', difficulty: 77, cost: 4000, cutoff: 170, rounds: 5, championPoints: 250, championPrize: 105000 },
  { id: 'roma', name: 'Masters 1000 Roma', category: 'ATP Masters 1000', surface: 'Clay', difficulty: 88, cost: 8000, cutoff: 90, rounds: 6, championPoints: 1000, championPrize: 1020000 },
  { id: 'wimbledon', name: 'Wimbledon', category: 'Grand Slam', surface: 'Grass', difficulty: 93, cost: 12000, cutoff: 128, rounds: 7, championPoints: 2000, championPrize: 3800000 }
];

const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(value)));
function random(state: CareerState) { state.seed = (state.seed * 1664525 + 1013904223) >>> 0; return state.seed / 4294967296; }
function addLog(state: CareerState, message: string) { state.history.unshift(`S${String(state.season)} · W${String(state.week).padStart(2, '0')} · ${message}`); state.history = state.history.slice(0, 8); }
function normalise(state: CareerState) {
  state.money = Math.max(0, Math.round(state.money));
  (['reputation', 'physical', 'confidence', 'power', 'consistency', 'serve', 'mentality'] as const).forEach((key) => { state[key] = clamp(state[key]); });
  state.entries = state.entries.filter((entry) => entry.points >= 0 && entry.week >= 1 && entry.week <= 52);
  state.points = state.entries.reduce((total, entry) => total + entry.points, 0);
}
function forceExhaustionInjury(state: CareerState) {
  if (state.physical === 0 && !state.injury) { state.injury = { name: 'agotamiento extremo', weeks: 3 }; state.analytics.injuries++; addLog(state, 'Lesión: agotamiento extremo. Debes parar tres semanas.'); }
}
function cpuPoints(rank: number) {
  const anchors = [[1, 11000], [3, 8000], [10, 3500], [50, 1000], [100, 550], [300, 150], [500, 15], [1000, 1]];
  for (let i = 1; i < anchors.length; i++) { const [leftRank, leftPoints] = anchors[i - 1]; const [rightRank, rightPoints] = anchors[i]; if (rank <= rightRank) { const t = (rank - leftRank) / (rightRank - leftRank); return Math.round(leftPoints + (rightPoints - leftPoints) * t); } }
  return 1;
}
function updateRanking(state: CareerState) {
  const before = state.rank;
  state.rank = 1 + Array.from({ length: 1000 }, (_, index) => cpuPoints(index + 1)).filter((points) => points > state.points).length;
  state.peakRank = Math.min(state.peakRank, state.rank); state.lastRankingChange = before - state.rank;
  return state.lastRankingChange;
}
function rating(state: CareerState, surface: Surface, tactic: Tactic) {
  const weight = surface === 'Clay' ? { power: .22, consistency: .36, serve: .18, mentality: .24 } : surface === 'Grass' ? { power: .29, consistency: .15, serve: .34, mentality: .22 } : { power: .28, consistency: .25, serve: .27, mentality: .20 };
  let value = state.power * weight.power + state.consistency * weight.consistency + state.serve * weight.serve + state.mentality * weight.mentality + state.confidence * .12 + state.physical * .10;
  if (tactic === 'serve') value += state.serve * .12 + state.mentality * .06;
  if (tactic === 'baseline') value += state.consistency * .13 + state.power * .07;
  if (tactic === 'drop') value += random(state) * 13 - 5;
  if (state.physical < 30) value -= (30 - state.physical) * .65;
  return value;
}
function stageIndex(tournament: Tournament, wins: number, champion: boolean) {
  if (champion) return 6;
  if (tournament.rounds === 5) return [0, 1, 3, 4, 5][wins] ?? 0;
  if (tournament.rounds === 6) return [0, 1, 2, 3, 4, 5][wins] ?? 0;
  return [0, 1, 2, 3, 3, 4, 5][wins] ?? 0;
}
function pointsFor(tournament: Tournament, wins: number, champion: boolean) { return pointTable[tournament.championPoints][stageIndex(tournament, wins, champion)]; }
function prizeFor(tournament: Tournament, wins: number, champion: boolean) { return Math.round(tournament.championPrize * prizeShare[stageIndex(tournament, wins, champion)]); }
function roundName(tournament: Tournament, won: number) { return rounds[Math.max(0, Math.min(tournament.rounds, won + 1))] ?? 'W'; }
export function rankingText(change: number) { return change === 0 ? 'sin cambios' : `${change > 0 ? '↑' : '↓'} ${Math.abs(change)} puestos`; }

export function createCareer(name: string, country: string, seed = Date.now()): CareerState {
  const state: CareerState = { version: 2, seed, name: name.trim().slice(0, 24) || 'Alex Romero', country: country.trim().slice(0, 24) || 'España', age: 18, week: 1, season: 1, retired: false, money: 6000, reputation: 48, physical: 86, confidence: 52, power: 45, consistency: 43, serve: 42, mentality: 44, staff: { coach: false, physio: false, psychologist: false }, entries: [{ week: 1, season: 1, points: 120, tournament: 'Ranking inicial' }], points: 120, rank: 500, peakRank: 500, titles: 0, wins: 0, losses: 0, injury: null, history: [], analytics: { tournaments: 0, wins: 0, losses: 0, upsets: 0, injuries: 0, tactic: { serve: 0, baseline: 0, drop: 0 } }, lastRankingChange: 0 };
  updateRanking(state); addLog(state, `Comienza tu carrera profesional en ${state.country}.`); return state;
}
function isOnCalendar(tournament: Tournament, week: number) {
  if (tournament.id === 'm15') return true;
  if (tournament.id === 'ch75') return (week >= 3 && week <= 14) || (week >= 32 && week <= 50);
  if (tournament.id === 'atp250') return (week >= 8 && week <= 17) || (week >= 30 && week <= 44);
  if (tournament.id === 'roma') return week >= 18 && week <= 22;
  return week >= 23 && week <= 28;
}
export function availableTournaments(state: CareerState) { return TOURNAMENTS.filter((tournament) => isOnCalendar(tournament, state.week) && (tournament.id === 'm15' || tournament.cutoff >= state.rank || state.reputation >= 75)); }
export function scheduledTournaments(week: number) { return TOURNAMENTS.filter((tournament) => isOnCalendar(tournament, week)); }
export function canEnter(state: CareerState, tournament: Tournament) { return !state.injury && isOnCalendar(tournament, state.week) && state.money >= tournament.cost && (state.rank <= tournament.cutoff || state.reputation >= 75); }
export function applyPreparation(state: CareerState, action: 'power' | 'recover' | 'sponsor' | StaffKey) {
  if (state.injury) return { ok: false, message: 'Estás de baja médica.' };
  if (action === 'power') { state.power = clamp(state.power + (state.staff.coach ? 9 : 7)); state.physical = clamp(state.physical - 20); addLog(state, 'Bloque de potencia: sube tu golpeo, baja tu físico.'); }
  if (action === 'recover') { if (state.money < 1500) return { ok: false, message: 'No alcanza el presupuesto para el tratamiento.' }; state.money -= 1500; state.physical = clamp(state.physical + (state.staff.physio ? 30 : 25)); addLog(state, 'Recuperación física completada.'); }
  if (action === 'sponsor') { state.money += 12000; state.confidence = clamp(state.confidence - 15); state.reputation = clamp(state.reputation - 10); addLog(state, 'Aceptas un patrocinio polémico.'); }
  if (action in STAFF_COST) { const staff = action as StaffKey; if (state.staff[staff]) return { ok: false, message: 'Ese profesional ya forma parte del equipo.' }; if (state.money < STAFF_COST[staff]) return { ok: false, message: 'No alcanza el presupuesto para su primer mes.' }; state.staff[staff] = true; addLog(state, `Incorporas ${staff === 'coach' ? 'un entrenador élite' : staff === 'physio' ? 'un fisioterapeuta TOP' : 'un psicólogo deportivo'} al equipo.`); }
  normalise(state); forceExhaustionInjury(state); return { ok: true, message: '' };
}
export function simulateTournament(state: CareerState, tournament: Tournament, tactic: Tactic): TournamentResult | null {
  if (!canEnter(state, tournament)) return null;
  state.money -= tournament.cost; state.analytics.tournaments++; state.analytics.tactic[tactic]++;
  let wins = 0; let firstProbability = 0;
  for (let round = 0; round < tournament.rounds; round++) {
    const rival = tournament.difficulty + round * 2.2 + (random(state) - .5) * 7;
    const chance = Math.max(.04, Math.min(.94, 1 / (1 + Math.exp((rival - rating(state, tournament.surface, tactic)) / 6.8))));
    if (round === 0) firstProbability = Math.round(chance * 100);
    state.physical = clamp(state.physical - (tournament.surface === 'Clay' ? 10 : 8));
    if (random(state) >= chance) { state.losses++; state.analytics.losses++; state.confidence = clamp(state.confidence - (state.staff.psychologist ? 6 : 12)); break; }
    wins++; state.wins++; state.analytics.wins++; state.confidence = clamp(state.confidence + 5); if (chance < .40) state.analytics.upsets++;
  }
  const champion = wins === tournament.rounds; const points = pointsFor(tournament, wins, champion); const prize = prizeFor(tournament, wins, champion);
  state.entries.push({ week: state.week, season: state.season, points, tournament: tournament.name }); state.money += prize; if (champion) state.titles++;
  normalise(state); forceExhaustionInjury(state); const change = updateRanking(state); const result: TournamentResult = { tournament, round: champion ? 'W' : roundName(tournament, wins), points, prize, matchWins: wins, probability: firstProbability, rankingChange: change, champion };
  addLog(state, `${tournament.name}: ${champion ? 'campeón' : `eliminado en ${result.round}`}, +${points} ATP y ${rankingText(change)}.`); return result;
}
export function rest(state: CareerState) { if (state.injury) return; state.physical = clamp(state.physical + (state.staff.physio ? 30 : 22)); state.confidence = clamp(state.confidence - 4); addLog(state, 'Descansas y preparas el siguiente bloque.'); }
export function advanceWeek(state: CareerState) {
  state.week++; if (state.week > 52) { state.week = 1; state.season++; state.age++; }
  const expiredEntries = state.entries.filter((entry) => state.season - entry.season >= 1 && entry.week === state.week); const expired = expiredEntries.reduce((sum, entry) => sum + entry.points, 0); state.entries = state.entries.filter((entry) => !expiredEntries.includes(entry));
  if (state.week % 4 === 0) { const cost = (state.staff.coach ? STAFF_COST.coach : 0) + (state.staff.physio ? STAFF_COST.physio : 0) + (state.staff.psychologist ? STAFF_COST.psychologist : 0); if (cost > state.money) { state.staff = { coach: false, physio: false, psychologist: false }; addLog(state, 'No puedes pagar al staff; el equipo se disuelve.'); } else if (cost) { state.money -= cost; addLog(state, `Pagas $${cost.toLocaleString('es-ES')} de staff mensual.`); } }
  if (state.injury) { state.injury.weeks--; state.physical = clamp(state.physical + (state.staff.physio ? 24 : 16)); if (state.injury.weeks <= 0) { addLog(state, `Alta médica: superas ${state.injury.name}.`); state.injury = null; } }
  else { const risk = Math.max(0, (78 - state.physical) / 1.2); if (random(state) * 100 < risk) { const weeks = state.physical < 25 ? 4 : 2; state.injury = { name: state.physical < 25 ? 'rotura muscular' : 'sobrecarga', weeks }; state.analytics.injuries++; addLog(state, `Lesión: ${state.injury.name}. Baja estimada: ${weeks} semanas.`); } }
  normalise(state); const change = updateRanking(state); if (expired) addLog(state, `Expiran ${expired} ATP (${rankingText(change)}).`); return { expired, change };
}
export function validateState(input: unknown): input is CareerState { const state = input as Partial<CareerState>; return !!state && state.version === 2 && typeof state.name === 'string' && typeof state.country === 'string' && typeof state.week === 'number' && Number.isInteger(state.week) && state.week >= 1 && state.week <= 52 && typeof state.season === 'number' && Number.isInteger(state.season) && state.season >= 1 && Array.isArray(state.entries) && !!state.staff && typeof state.staff.coach === 'boolean' && typeof state.staff.physio === 'boolean' && typeof state.staff.psychologist === 'boolean' && typeof state.money === 'number' && typeof state.points === 'number'; }
