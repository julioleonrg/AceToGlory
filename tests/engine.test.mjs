import test from 'node:test';
import assert from 'node:assert/strict';
import { TOURNAMENTS, advanceWeek, applyPreparation, canEnter, createCareer, simulateTournament } from '../public/js/engine.js';

test('la carrera inicial tiene ranking ATP y recursos válidos', () => {
  const career = createCareer('Lucía <b>Test</b>', 'España', 42);
  assert.equal(career.points, 120);
  assert.ok(career.rank > 300 && career.rank < 500);
  assert.ok(career.money >= 0);
});

test('no permite entrar en un torneo sin presupuesto o ranking', () => {
  const career = createCareer('Alex', 'España', 5);
  career.money = 0;
  const before = JSON.stringify(career);
  assert.equal(canEnter(career, TOURNAMENTS[1]), false);
  assert.equal(simulateTournament(career, TOURNAMENTS[1], 'serve'), null);
  assert.equal(JSON.stringify(career), before);
});

test('los atributos y el presupuesto nunca caen por debajo de cero', () => {
  const career = createCareer('Alex', 'España', 5);
  career.physical = 1;
  applyPreparation(career, 'power');
  assert.equal(career.physical, 0);
  assert.ok(career.money >= 0);
  assert.equal(career.injury?.weeks, 3);
});

test('la simulación es reproducible con la misma semilla', () => {
  const first = createCareer('Alex', 'España', 991);
  const second = createCareer('Alex', 'España', 991);
  const a = simulateTournament(first, TOURNAMENTS[0], 'baseline');
  const b = simulateTournament(second, TOURNAMENTS[0], 'baseline');
  assert.deepEqual(a, b);
  assert.equal(first.points, second.points);
  assert.equal(first.money, second.money);
});

test('los puntos ATP expiran al cumplir 52 semanas', () => {
  const career = createCareer('Alex', 'España', 7);
  for (let index = 0; index < 52; index++) advanceWeek(career);
  assert.equal(career.season, 2);
  assert.equal(career.week, 1);
  assert.equal(career.points, 0);
});

test('el staff se disuelve si no puede pagarse y no crea deuda', () => {
  const career = createCareer('Alex', 'España', 9);
  assert.equal(applyPreparation(career, 'coach').ok, true);
  for (let index = 0; index < 7; index++) advanceWeek(career);
  assert.equal(career.staff.coach, false);
  assert.ok(career.money >= 0);
});
