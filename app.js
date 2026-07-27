const $ = (selector) => document.querySelector(selector);
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(value)));
const state = { name: '', week: 1, rank: 442, peak: 442, points: 120, money: 6000, physical: 86, confidence: 52, reputation: 48, pot: 45, con: 43, srv: 42, mnt: 44, wins: 0, losses: 0, titles: 0, history: [], phase: 0, recoveryWeeks: 0 };

// Puntos y premios aproximados a los cuadros reales: campeón de cada categoría.
const tournaments = [
  { name: 'ITF M15 Valencia', surface: 'TIERRA BATIDA', type: 'ITF WORLD TOUR', cost: 650, difficulty: 48, reward: 15, purse: 2200 },
  { name: 'Challenger de Madrid', surface: 'PISTA RÁPIDA', type: 'ATP CHALLENGER 75', cost: 1800, difficulty: 62, reward: 75, purse: 11200 },
  { name: 'ATP 250 Estoril', surface: 'TIERRA BATIDA', type: 'ATP 250', cost: 4000, difficulty: 75, reward: 250, purse: 105000 },
  { name: 'Masters de Roma', surface: 'TIERRA BATIDA', type: 'ATP MASTERS 1000', cost: 8000, difficulty: 87, reward: 1000, purse: 1020000 },
  { name: 'Wimbledon', surface: 'HIERBA', type: 'GRAND SLAM', cost: 12000, difficulty: 92, reward: 2000, purse: 3800000 }
];

function ovr() { return Math.round((state.pot + state.con + state.srv + state.mnt) / 4); }
function fmt(n) { return new Intl.NumberFormat('es-ES').format(Math.max(0, Math.round(n))); }
function injury() { return clamp((80 - state.physical) / 1.5, 0, 100); }
function log(text) { state.history.unshift({ week: state.week, text }); state.history = state.history.slice(0, 4); }
function progress(value) { return clamp(value); }
function normalise() {
  ['physical', 'confidence', 'reputation', 'pot', 'con', 'srv', 'mnt'].forEach((key) => { state[key] = clamp(state[key]); });
  state.money = Math.max(0, Math.round(state.money));
  state.points = Math.max(0, Math.round(state.points));
}

// Curva simplificada basada en los rangos ATP indicados en el GDD; evita saltos artificiales.
function rankFromPoints(points) {
  if (points < 150) return clamp(1000 - points * 4.67, 301, 1000);
  if (points < 550) return clamp(300 - (points - 150) * 0.5, 101, 300);
  if (points < 1000) return clamp(100 - (points - 550) * 0.111, 51, 100);
  if (points < 3500) return clamp(50 - (points - 1000) * 0.016, 11, 50);
  if (points < 8000) return clamp(10 - (points - 3500) * 0.00134, 4, 10);
  return clamp(3 - (points - 8000) / 2500, 1, 3);
}
function refreshRanking() {
  const oldRank = state.rank;
  state.rank = rankFromPoints(state.points);
  state.peak = Math.min(state.peak, state.rank);
  return oldRank - state.rank;
}
function rankingText(change) { return change === 0 ? 'sin cambios en ranking' : `${change > 0 ? '↑' : '↓'} ${Math.abs(change)} puestos`; }
function shell(content) { return `<div class="shell"><header class="topbar"><div class="brand">ACE <i>to</i> GLORY</div><div class="season">CARRERA ATP · 2026</div></header>${content}</div>`; }

function renderStart() {
  $('#app').innerHTML = shell(`<section class="hero"><div><div class="eyebrow">Tu historia empieza en la pista</div><h1>De promesa a <em>leyenda.</em></h1><p class="intro">Forja una carrera ATP en decisiones. Entrena tu juego, administra tu equipo y encuentra tu temple cuando el partido se decide en un punto.</p></div><form class="start-card" id="start-form"><label for="name">Nombre de tu tenista</label><input id="name" maxlength="24" placeholder="Ej. Mateo Navarro" autocomplete="name" autofocus /><button class="btn" type="submit">EMPEZAR CARRERA →</button><p class="mini">15 decisiones. Una sola leyenda.</p></form></section>`);
  const start = () => { state.name = $('#name').value.trim() || 'Alex Romero'; log('Tu aventura profesional comienza en Valencia.'); renderGame(); };
  $('#start-form').addEventListener('submit', (event) => { event.preventDefault(); start(); });
  // Algunos navegadores no respetan autofocus tras insertar HTML dinámicamente.
  setTimeout(() => $('#name')?.focus(), 0);
}

function sidebar() {
  const stats = [['POTENCIA', state.pot], ['CONSISTENCIA', state.con], ['SERVICIO', state.srv], ['MENTALIDAD', state.mnt], ['FÍSICO', state.physical]];
  return `<aside class="sidebar"><section class="panel player-card"><div class="flag">🇪🇸</div><div class="player-name">${state.name}</div><div class="rank">ATP #${fmt(state.rank)} · OVR ${ovr()}</div>${stats.map(([name, value]) => `<div class="stat"><div class="stat-row"><span>${name}</span><b>${value}</b></div><div class="bar"><span style="width:${progress(value)}%"></span></div></div>`).join('')}</section><section class="panel resources"><div class="resource"><span>PREMIO</span><b>$${fmt(state.money)}</b></div><div class="resource"><span>CONFIANZA</span><b>${state.confidence}</b></div><div class="resource"><span>RIESGO LESIÓN</span><b>${injury()}%</b></div><div class="resource"><span>PUNTOS ATP</span><b>${fmt(state.points)}</b></div></section></aside>`;
}

function optionsForPhase() {
  const tournament = tournaments[Math.min(Math.floor((state.week - 1) / 3), tournaments.length - 1)];
  const events = [
    { tag: 'PREPARACIÓN', title: 'El bloque empieza antes de entrar a la pista.', text: 'El cuerpo tiene margen, pero una elección agresiva puede convertir el siguiente torneo en una apuesta peligrosa.', choices: [
      ['Bloque de potencia intensivo', '+7 POTENCIA · −20 físico', () => { state.pot += 7; state.physical -= 20; log('Un bloque explosivo eleva tu potencia, a costa de mucha carga física.'); }],
      ['Recuperación con fisioterapeuta', '+25 físico · −$1.500', () => { state.physical += 25; state.money -= 1500; log('El fisioterapeuta te devuelve energía para competir.'); }],
      ['Contrato de patrocinio polémico', '+$12.000 · −15 confianza · −10 reputación', () => { state.money += 12000; state.confidence -= 15; state.reputation -= 10; log('El patrocinio financia tu temporada, pero tensiona al equipo.'); }]
    ] },
    { tag: `CALENDARIO · ${tournament.surface}`, title: `¿Apuntas a ${tournament.name}?`, text: `${tournament.type}. Viaje y preparación: $${fmt(tournament.cost)}. El cuadro está poblado por rivales de OVR ${tournament.difficulty}. Los ${fmt(tournament.reward)} ATP y $${fmt(tournament.purse)} corresponden al campeón.`, choices: [
      ['Inscribirme y buscar el golpe', `Coste $${fmt(tournament.cost)} · hasta +${tournament.reward} ATP`, () => { state.money -= tournament.cost; state.current = tournament; log(`Te inscribes en ${tournament.name}.`); }],
      ['Jugar un ITF de menor nivel', '+15 ATP · +$2.200 · −10 físico', () => { state.money += 2200; state.points += 15; state.physical -= 10; const change = refreshRanking(); log(`Ganas un ITF: +15 ATP, +$2.200 y ${rankingText(change)}.`); }],
      ['Descansar esta semana', '+25 físico · −5 confianza', () => { state.physical += 25; state.confidence -= 5; log('Descansas y dejas pasar la oportunidad de sumar puntos.'); }]
    ] },
    { tag: 'MOMENTO CLUTCH', title: '30–40. El punto que puede cambiar tu torneo.', text: `Rival de OVR ${tournament.difficulty}. La presión no suma igual para todos: tu confianza, físico y elección táctica modifican una probabilidad de victoria visible tras el partido.`, choices: [
      ['Saque y volea', 'Prioriza SERVICIO + MENTALIDAD', () => match(tournament, 'serve')],
      ['Intercambio desde el fondo', 'Prioriza CONSISTENCIA + POTENCIA', () => match(tournament, 'baseline')],
      ['Dejada sorpresa', 'Volatilidad alta · gran premio si funciona', () => match(tournament, 'drop')]
    ] }
  ];
  return events[state.phase];
}

function match(tournament, style) {
  const surface = tournament.surface === 'HIERBA' ? { srv: .25, pot: .15, con: -.15 } : tournament.surface === 'PISTA RÁPIDA' ? { srv: .10, pot: .10, con: 0 } : { srv: -.20, pot: 0, con: .20 };
  let rating = ovr() + state.confidence * .11 + state.physical * .09 + state.mnt * .08;
  rating += state.srv * surface.srv + state.pot * surface.pot + state.con * surface.con;
  if (style === 'serve') rating += state.srv * .18 + state.mnt * .12;
  if (style === 'baseline') rating += state.con * .18 + state.pot * .10;
  if (style === 'drop') rating += Math.random() * 22 - 8;
  if (state.physical < 30) rating -= (30 - state.physical) * .55;
  const chance = clamp(100 / (1 + Math.exp((tournament.difficulty - rating) / 6.5)), 5, 92);
  const won = Math.random() * 100 < chance;
  state.physical -= won ? 18 : 13;
  normalise();
  if (won) {
    const share = chance < 35 ? .16 : chance < 52 ? .25 : chance < 68 ? .42 : .64;
    const points = Math.max(1, Math.round(tournament.reward * share));
    const cash = Math.round(tournament.purse * share);
    state.points += points; state.money += cash; state.confidence += 12; state.wins += Math.round(2 + share * 5);
    if (share >= .64) state.titles += 1;
    normalise(); const change = refreshRanking();
    log(`Victoria decisiva: +${points} ATP, +$${fmt(cash)} y ${rankingText(change)}.`);
    state.result = { won: true, points, cash, chance, change, tournament };
  } else {
    state.losses += 1; state.confidence -= 12; normalise(); const change = refreshRanking();
    log(`Caes en un partido de ${chance}% de opciones; ${rankingText(change)}.`);
    state.result = { won: false, chance, change, tournament };
  }
  renderResult();
}

function renderRecovery() {
  const lostPoints = Math.max(3, Math.round(state.points * .035));
  state.points = Math.max(0, state.points - lostPoints);
  state.physical = clamp(state.physical + 18); state.confidence = clamp(state.confidence - 3);
  const change = refreshRanking();
  state.recoveryWeeks -= 1;
  log(`Recuperación obligatoria: −${lostPoints} ATP por puntos a defender y ${rankingText(change)}.`);
  $('#app').innerHTML = shell(`<div class="result panel"><div class="eyebrow">LESIÓN / AGOTAMIENTO</div><div class="score">RECUPERACIÓN</div><h2>Tu físico llegó al límite.</h2><p>Esta semana no puedes competir. Se recuperan 18 puntos físicos; mientras estás fuera, expiran puntos ATP y el ranking baja. Semanas de baja restantes: ${state.recoveryWeeks}.</p><button class="btn" id="recover">DEJAR PASAR UNA SEMANA →</button></div>`);
  $('#recover').onclick = () => { state.week++; if (state.recoveryWeeks > 0) renderRecovery(); else { log('Vuelves a entrenar con el alta médica.'); state.phase = 0; renderGame(); } };
}

function renderGame() {
  normalise();
  if (state.physical === 0) { state.recoveryWeeks = Math.max(state.recoveryWeeks, 3); renderRecovery(); return; }
  const event = optionsForPhase();
  $('#app').innerHTML = shell(`<div class="game">${sidebar()}<section class="stage"><div class="headline"><h2>La carrera continúa.</h2><div class="week">BLOQUE ${String(state.week).padStart(2, '0')} / 15</div></div><article class="panel event"><div class="event-content"><span class="tag">${event.tag}</span><h3>${event.title}</h3><p>${event.text}</p><div class="choices">${event.choices.map((choice, index) => `<button class="choice" data-choice="${index}"><strong>${choice[0]}</strong><small>${choice[1]}</small><div class="impact">ELEGIR →</div></button>`).join('')}</div></div></article><section class="panel log"><h4>CRÓNICA DE CARRERA</h4>${state.history.map((item) => `<div class="log-item"><span>S${String(item.week).padStart(2, '0')}</span>${item.text}</div>`).join('')}</section></section></div>`);
  document.querySelectorAll('[data-choice]').forEach((button) => button.onclick = () => { event.choices[+button.dataset.choice][2](); normalise(); if (state.phase !== 2) { state.phase++; renderGame(); } });
}

function renderResult() {
  const result = state.result;
  $('#app').innerHTML = shell(`<div class="result panel"><div class="eyebrow">${result.tournament.name} · PROBABILIDAD PREVIA ${result.chance}%</div><div class="score">${result.won ? 'VICTORIA' : 'DERROTA'}</div><h2>${result.won ? 'El estadio se rinde ante ti.' : 'La pista no perdona, pero la carrera sigue.'}</h2><p>${result.won ? `Resultado del torneo: +${result.points} ATP, $${fmt(result.cash)} en premios y ${rankingText(result.change)}.` : `La diferencia de nivel y el estado de forma se impusieron. Ranking: ${rankingText(result.change)}.`}</p><button class="btn" id="next">${state.week >= 15 ? 'VER MI LEYENDA' : 'SIGUIENTE BLOQUE →'}</button></div>`);
  $('#next').onclick = () => { if (state.week >= 15) return renderLegend(); state.week++; state.phase = 0; state.current = null; if (state.physical === 0) { state.recoveryWeeks = 3; renderRecovery(); } else renderGame(); };
}

function renderLegend() {
  const nickname = state.peak < 30 ? 'El Huracán' : state.peak < 100 ? 'La Revelación' : state.wins > state.losses ? 'El Incansable' : 'La Promesa Rota';
  $('#app').innerHTML = shell(`<section class="legend"><div class="eyebrow">TU CARRERA · ARCHIVO ATP</div><h1>${state.name}</h1><p>${nickname}</p><div class="peak">#${fmt(state.peak)}</div><div class="eyebrow">MEJOR RANKING ATP</div><div class="legend-grid"><div><b>${state.titles}</b><span>Títulos</span></div><div><b>${state.wins}–${state.losses}</b><span>Victorias</span></div><div><b>$${fmt(state.money)}</b><span>Premios</span></div></div><p>De las pistas modestas a una carrera con historia. El siguiente partido siempre fue el más importante.</p><button class="btn" id="share">COMPARTIR MI LEYENDA</button><button class="btn secondary" id="again" style="margin-top:10px">NUEVA CARRERA</button></section>`);
  $('#share').onclick = () => { navigator.clipboard?.writeText(`${state.name} alcanzó el #${state.peak} ATP en Ace to Glory.`); const toast = document.createElement('div'); toast.className = 'toast'; toast.textContent = 'Resultado copiado para compartir'; document.body.append(toast); setTimeout(() => toast.remove(), 1800); };
  $('#again').onclick = () => location.reload();
}

renderStart();
