import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_MINI_GAME_IDS,
  BAYWALK_PHOTO_SHOTS,
  CAMPUS_HOOP_SHOTS,
  createBaristaOrders,
  createBpoTickets,
  createDebugRounds,
  createPackBagDeck,
  createSukliRounds,
  evaluateHoopShot,
  evaluateMiniGameRank,
  evaluatePhotoFraming,
  evaluateStampAccuracy,
  getLandmarkMiniGameId,
  getMiniGameMeta,
  getTusokStage,
  REGISTRAR_STAMP_ROUNDS,
  scoreBaristaRun,
  scoreBpoRun,
  scoreDebugRun,
  scoreGrabDashRun,
  scoreHoopsRun,
  scorePackBagRun,
  scorePhotoRun,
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

test('At least 10 distinct playable mini-games are registered with metadata', () => {
  assert.ok(ALL_MINI_GAME_IDS.length >= 10, `Expected >= 10 mini-games, got ${ALL_MINI_GAME_IDS.length}`);
  assert.equal(new Set(ALL_MINI_GAME_IDS).size, ALL_MINI_GAME_IDS.length);
  for (const id of ALL_MINI_GAME_IDS) {
    const meta = getMiniGameMeta(id);
    assert.ok(meta.title.length > 3);
    assert.ok(meta.rewardPreview.length > 3);
  }
});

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

test('6 new Manila mini-games (Grab Motor, Barista, BPO, Hoops, Pisonet Debug, Baywalk Photo) score accurately', () => {
  // 5. Grab Motor Express Dodge
  assert.equal(evaluateMiniGameRank(scoreGrabDashRun(950, 0, 5)), 'gold');
  assert.ok(scoreGrabDashRun(900, 3, 1) < scoreGrabDashRun(900, 0, 5));

  // 6. BGC Barista Brew
  const drinks = createBaristaOrders(11, 4);
  assert.equal(drinks.length, 4);
  assert.equal(drinks[0].steps.length, 3);
  assert.equal(evaluateMiniGameRank(scoreBaristaRun(4, 0, 18, 4)), 'gold');

  // 7. Makati BPO Live Ticket Sprint
  const tickets = createBpoTickets(7, 5);
  assert.equal(tickets.length, 5);
  assert.equal(evaluateMiniGameRank(scoreBpoRun(5, 5, 20)), 'gold');

  // 8. U-Belt Court Free-Throw Shootout
  const swish = evaluateHoopShot(CAMPUS_HOOP_SHOTS[0].targetCenter, CAMPUS_HOOP_SHOTS[0]);
  assert.equal(swish.outcome, 'swish');
  assert.equal(swish.points, 3);
  assert.equal(evaluateMiniGameRank(scoreHoopsRun(16, 18)), 'gold');

  // 9. Recto Pisonet & Thesis Code Fix
  const bugs = createDebugRounds(13, 5);
  assert.equal(bugs.length, 5);
  assert.equal(evaluateMiniGameRank(scoreDebugRun(5, 5, 16)), 'gold');

  // 10. Manila Bay Sunset Framing Shot
  const snap = evaluatePhotoFraming(BAYWALK_PHOTO_SHOTS[0].targetCenter, BAYWALK_PHOTO_SHOTS[0]);
  assert.equal(snap.quality, 'perfect');
  assert.equal(snap.points, 20);
  assert.equal(evaluateMiniGameRank(scorePhotoRun(92, 100)), 'gold');
});

test('ANTI-CHEAT: landmark mini-games enforce location matching and daily cap', () => {
  let state = createInitialProgress();
  assert.equal(getLandmarkMiniGameId('sampaloc_dorm'), 'pack_bag');
  assert.equal(getLandmarkMiniGameId('ubelt_campus'), 'registrar_rush');
  assert.equal(getLandmarkMiniGameId('cubao_terminal'), 'grab_motor_dash');
  assert.equal(getLandmarkMiniGameId('bgc_cafe'), 'barista_brew');
  assert.equal(getLandmarkMiniGameId('makati_bpo'), 'bpo_typing');
  assert.equal(getLandmarkMiniGameId('recto_hub'), 'pisonet_debug');
  assert.equal(getLandmarkMiniGameId('vito_cruz_hub'), 'campus_hoops');
  assert.equal(getLandmarkMiniGameId('baywalk_sunset'), 'baywalk_photo');

  // Wrong landmark -> rejected cleanly!
  const wrongPlace = applyLandmarkMiniGameResult(state, 'ubelt_campus', {
    miniGameId: 'pack_bag',
    score: 95,
    rank: 'gold',
    summary: 'Test',
  });
  assert.equal(wrongPlace.dailyCaps.minigamesPlayed, 0);

  // Valid play #1 at Cubao (Grab Motor Dash -> Gold +₱260)
  const beforeCash = state.cash;
  state = applyLandmarkMiniGameResult(state, 'cubao_terminal', {
    miniGameId: 'grab_motor_dash',
    score: 94,
    rank: 'gold',
    summary: '5 hot orders',
  });
  assert.equal(state.cash, beforeCash + 260);
  assert.equal(state.dailyCaps.minigamesPlayed, 1);

  // Fill remaining daily mini-game plays up to DAILY_LIMITS.minigames
  for (let i = 1; i < DAILY_LIMITS.minigames; i++) {
    state = { ...state, energy: 90 };
    state = applyLandmarkMiniGameResult(state, 'sampaloc_dorm', {
      miniGameId: 'pack_bag',
      score: 90,
      rank: 'gold',
      summary: 'Packed!',
    });
  }
  assert.equal(state.dailyCaps.minigamesPlayed, DAILY_LIMITS.minigames);

  // Next play on the same day is BLOCKED!
  assert.equal(canPlayLandmarkMiniGame(state, 'pack_bag').ok, false);
  const blocked = applyLandmarkMiniGameResult(state, 'sampaloc_dorm', {
    miniGameId: 'pack_bag',
    score: 100,
    rank: 'gold',
    summary: 'Blocked',
  });
  assert.equal(blocked.dailyCaps.minigamesPlayed, DAILY_LIMITS.minigames);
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
