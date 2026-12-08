import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPackBagDeck,
  createSukliRounds,
  evaluateMiniGameRank,
  evaluateStampAccuracy,
  getLandmarkMiniGameId,
  getTusokStage,
  REGISTRAR_STAMP_ROUNDS,
  scorePackBagRun,
  scoreSukliRun,
  scoreTusokRun,
} from './minigames';
import {
  applyLandmarkMiniGameResult,
  canPlayLandmarkMiniGame,
  completeCurrentQuestStep,
  createInitialProgress,
  DAILY_LIMITS,
} from './simulation';

test('Pack-Up Dash deck always has 4 essentials and 4 distractions, and scores speed & accuracy', () => {
  const deck = createPackBagDeck(42);
  assert.equal(deck.length, 8);
  assert.equal(deck.filter((i) => i.essential).length, 4);
  assert.equal(deck.filter((i) => !i.essential).length, 4);

  const goldScore = scorePackBagRun(4, 0, 14, 18);
  assert.equal(evaluateMiniGameRank(goldScore), 'gold');

  const penalized = scorePackBagRun(4, 3, 2, 18);
  assert.ok(penalized < goldScore);
});

test('Registrar Stamp Rush evaluates bullseye, green zone, and miss cleanly', () => {
  const round = REGISTRAR_STAMP_ROUNDS[0];
  const bull = evaluateStampAccuracy(round.targetCenter, round);
  assert.equal(bull.hit, 'bullseye');
  assert.equal(bull.points, 20);

  const good = evaluateStampAccuracy(round.targetCenter + round.goldHalfWidth + 4, round);
  assert.equal(good.hit, 'good');
  assert.equal(good.points, 14);

  const miss = evaluateStampAccuracy(95, round);
  assert.equal(miss.hit, 'miss');
  assert.equal(miss.points, 2);
});

test('Tusok-Tusok Grill classifies raw, golden, and burnt heat zones accurately', () => {
  assert.equal(getTusokStage(35, 58, 84), 'raw');
  assert.equal(getTusokStage(70, 58, 84), 'golden');
  assert.equal(getTusokStage(92, 58, 84), 'burnt');

  assert.equal(evaluateMiniGameRank(scoreTusokRun(6, 0, 6)), 'gold');
  assert.ok(scoreTusokRun(3, 2, 6) < scoreTusokRun(6, 0, 6));
});

test('Jeepney Sukli Rush generates exact Philippine peso change with 4 unique options', () => {
  const rounds = createSukliRounds(19, 5);
  assert.equal(rounds.length, 5);
  for (const r of rounds) {
    assert.equal(r.correctChangePhp, r.paidPhp - r.farePhp);
    assert.equal(r.optionsPhp.length, 4);
    assert.equal(new Set(r.optionsPhp).size, 4);
    assert.ok(r.optionsPhp.includes(r.correctChangePhp));
  }
  assert.equal(evaluateMiniGameRank(scoreSukliRun(5, 5, 18)), 'gold');
});

test('ANTI-CHEAT: landmark mini-games enforce location matching and 2/day cap', () => {
  let state = createInitialProgress();
  assert.equal(getLandmarkMiniGameId('sampaloc_dorm'), 'pack_bag');
  assert.equal(getLandmarkMiniGameId('ubelt_campus'), 'registrar_rush');

  // Wrong landmark -> rejected cleanly!
  const wrongPlace = applyLandmarkMiniGameResult(state, 'ubelt_campus', {
    miniGameId: 'pack_bag',
    score: 95,
    rank: 'gold',
    summary: 'Test',
  });
  assert.equal(wrongPlace.dailyCaps.minigamesPlayed, 0);

  // Valid play #1 at Quiapo (Jeepney Sukli -> Gold +₱190)
  const beforeCash = state.cash;
  state = applyLandmarkMiniGameResult(state, 'quiapo_hub', {
    miniGameId: 'jeepney_sukli',
    score: 94,
    rank: 'gold',
    summary: '5/5 exact sukli',
  });
  assert.equal(state.cash, beforeCash + 190);
  assert.equal(state.dailyCaps.minigamesPlayed, 1);

  // Valid play #2 -> hits daily cap (2/2)
  state = applyLandmarkMiniGameResult(state, 'ubelt_campus', {
    miniGameId: 'registrar_rush',
    score: 88,
    rank: 'gold',
    summary: '5/5 stamped',
  });
  assert.equal(state.dailyCaps.minigamesPlayed, DAILY_LIMITS.minigames);

  // 3rd play on the same day is BLOCKED!
  assert.equal(canPlayLandmarkMiniGame(state, 'pack_bag').ok, false);
  const blockedThird = applyLandmarkMiniGameResult(state, 'sampaloc_dorm', {
    miniGameId: 'pack_bag',
    score: 100,
    rank: 'gold',
    summary: 'Blocked',
  });
  assert.equal(blockedThird.dailyCaps.minigamesPlayed, DAILY_LIMITS.minigames);
});

test('Story quest mini-game Gold rank awards bonus stats on top of quest completion', () => {
  const start = createInitialProgress();
  const baseAcad = start.academics;

  const completedGold = completeCurrentQuestStep(start, 'sampaloc_dorm', undefined, {
    miniGameId: 'pack_bag',
    score: 92,
    rank: 'gold',
    summary: 'Packed all 4 fast!',
  });

  assert.equal(completedGold.storyIndex, 1);
  assert.equal(completedGold.academics, baseAcad + 4);
  assert.ok(completedGold.lastToast.includes('GOLD'));
});
