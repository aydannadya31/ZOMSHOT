import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ACCOUNT_LEVEL,
  compareLeaderboardEntries,
  computeAccountLevelBonus,
  computeLeaderboardRanking,
  createInitialAccountProgression,
  creditScorePoints,
  getNextAccountLevelCost,
  isGoogleAuthUser,
  mergeAccountProgression,
  purchaseAccountLevel,
} from './accountLevel';
import {
  LEADERBOARD_TOP_LIMIT,
  mapDocToLeaderboardRow,
  selectTopLeaderboardRows,
  sortAllLeaderboardRows,
  type LeaderboardRow,
} from './cloudSave';

test('purchasing account levels starts at 10,000 points and compounds by +13% per level', () => {
  const initial = createInitialAccountProgression(25_000);
  const cost1 = getNextAccountLevelCost(1);
  assert.equal(cost1, 10_000);

  const buy1 = purchaseAccountLevel(initial);
  assert.equal(buy1.ok, true);
  assert.equal(buy1.cost, 10_000);
  assert.equal(buy1.state.accountLevel, 2);
  assert.equal(buy1.state.scorePoints, 15_000);
  assert.equal(buy1.state.totalScoreSpent, 10_000);

  const cost2 = getNextAccountLevelCost(2);
  assert.equal(cost2, 11_300); // 10,000 * 1.13
  const cost3 = getNextAccountLevelCost(3);
  assert.equal(cost3, 12_769); // Math.round(10,000 * 1.13^2)
  const cost4 = getNextAccountLevelCost(4);
  assert.equal(cost4, Math.round(10_000 * Math.pow(1.13, 3)));

  const buy2 = purchaseAccountLevel(buy1.state);
  assert.equal(buy2.ok, true);
  assert.equal(buy2.cost, 11_300);
  assert.equal(buy2.state.accountLevel, 3);
  assert.equal(buy2.state.scorePoints, 15_000 - 11_300);

  // Insufficient points fails cleanly without altering state (3,700 < 12,769)
  const buy3 = purchaseAccountLevel(buy2.state);
  assert.equal(buy3.ok, false);
  assert.equal(buy3.reason, 'insufficient_points');
  assert.deepEqual(buy3.state, buy2.state);

  // Crediting earned run points replenishes spendable balance
  const credited = creditScorePoints(buy2.state, 15_000);
  assert.equal(credited.scorePoints, buy2.state.scorePoints + 15_000);

  // Unlimited levels: purchasing past Lv.50 and Lv.100 works with finite scaling costs and growing stats
  assert.equal(MAX_ACCOUNT_LEVEL, Number.POSITIVE_INFINITY);
  const atLv50 = { scorePoints: 20_000_000, accountLevel: 50, totalScoreSpent: 30_000_000 };
  const buy51 = purchaseAccountLevel(atLv50);
  assert.equal(buy51.ok, true);
  assert.equal(buy51.state.accountLevel, 51);
  assert.ok(buy51.cost > 0 && Number.isFinite(buy51.cost));

  const atLv120 = { scorePoints: 60_000_000, accountLevel: 120, totalScoreSpent: 100_000_000 };
  const buy121 = purchaseAccountLevel(atLv120);
  assert.equal(buy121.ok, true);
  assert.equal(buy121.state.accountLevel, 121);
  assert.ok(buy121.cost > buy51.cost && Number.isFinite(buy121.cost));

  const bonus50 = computeAccountLevelBonus(50);
  const bonus120 = computeAccountLevelBonus(120);
  assert.ok(bonus120.bonusMaxHp > bonus50.bonusMaxHp);
  assert.ok(bonus120.bonusDamagePct > bonus50.bonusDamagePct);
  assert.ok(bonus120.startingCoins > bonus50.startingCoins);
});

test('account level grants separate starting bonuses without changing in-game W/H/S/A upgrades', () => {
  const lv1 = computeAccountLevelBonus(1);
  assert.equal(lv1.bonusLevels, 0);
  assert.equal(lv1.bonusMaxHp, 0);
  assert.equal(lv1.bonusMaxShield, 0);
  assert.equal(lv1.bonusDamagePct, 0);
  assert.equal(lv1.startingCoins, 0);

  const lv2 = computeAccountLevelBonus(2);
  assert.equal(lv2.bonusLevels, 1);
  assert.equal(lv2.bonusMaxHp, 12);
  assert.equal(lv2.bonusMaxShield, 8);
  assert.equal(lv2.bonusDamagePct, 4);
  assert.equal(lv2.startingCoins, 15);
  assert.ok(lv2.bonusArmor > 0);

  const lv5 = computeAccountLevelBonus(5);
  assert.ok(lv5.bonusMaxHp > lv2.bonusMaxHp);
  assert.ok(lv5.bonusMaxShield > lv2.bonusMaxShield);
  assert.ok(lv5.bonusDamagePct > lv2.bonusDamagePct);
  assert.ok(lv5.startingCoins > lv2.startingCoins);
  assert.equal(lv5.bonusStartingMaterials, 1);
});

test('spending points directly impacts composite leaderboard ranking and top player has highest achievements + development + points', () => {
  const beforeSpend = computeLeaderboardRanking({
    scorePoints: 15_000,
    achievementsCount: 2,
    accountLevel: 1,
    highestRound: 2,
    unlockedMapsCount: 1,
  });

  // Spend 10,000 points to buy Lv.2 -> remaining score drops by 10,000 while development increases by 2,500
  const afterSpend = computeLeaderboardRanking({
    scorePoints: 5_000,
    achievementsCount: 2,
    accountLevel: 2,
    highestRound: 2,
    unlockedMapsCount: 1,
  });

  assert.ok(
    afterSpend.rankingScore < beforeSpend.rankingScore,
    'Spending points should noticeably lower immediate rankingScore on the leaderboard'
  );
  assert.ok(
    afterSpend.developmentScore > beforeSpend.developmentScore,
    'Buying a level increases developmentScore'
  );

  // Compare 3 players: top player has highest achievements + development + points
  const veteran = computeLeaderboardRanking({
    scorePoints: 4500,
    achievementsCount: 12,
    accountLevel: 8,
    highestRound: 10,
    unlockedMapsCount: 4,
  });
  const midPlayer = computeLeaderboardRanking({
    scorePoints: 3000,
    achievementsCount: 5,
    accountLevel: 4,
    highestRound: 5,
    unlockedMapsCount: 2,
  });
  const rookie = computeLeaderboardRanking({
    scorePoints: 800,
    achievementsCount: 1,
    accountLevel: 1,
    highestRound: 1,
    unlockedMapsCount: 1,
  });

  const rows = [
    {
      uid: 'rookie',
      displayName: 'Rookie',
      scorePoints: 800,
      bestScore: 800,
      accountLevel: 1,
      achievementsCount: 1,
      developmentScore: rookie.developmentScore,
      rankingScore: rookie.rankingScore,
    },
    {
      uid: 'veteran',
      displayName: 'Veteran',
      scorePoints: 4500,
      bestScore: 9000,
      accountLevel: 8,
      achievementsCount: 12,
      developmentScore: veteran.developmentScore,
      rankingScore: veteran.rankingScore,
    },
    {
      uid: 'mid',
      displayName: 'Mid',
      scorePoints: 3000,
      bestScore: 4000,
      accountLevel: 4,
      achievementsCount: 5,
      developmentScore: midPlayer.developmentScore,
      rankingScore: midPlayer.rankingScore,
    },
  ];

  rows.sort(compareLeaderboardEntries);
  assert.deepEqual(
    rows.map((r) => r.uid),
    ['veteran', 'mid', 'rookie']
  );
});

test('isGoogleAuthUser strictly permits verified Google accounts and excludes guests/anonymous users', () => {
  assert.equal(isGoogleAuthUser(null), false);
  assert.equal(isGoogleAuthUser(undefined), false);
  assert.equal(
    isGoogleAuthUser({ isAnonymous: true, emailVerified: false, providerData: [] }),
    false
  );
  assert.equal(
    isGoogleAuthUser({
      isAnonymous: false,
      emailVerified: true,
      providerData: [{ providerId: 'password' }],
    }),
    false
  );
  assert.equal(
    isGoogleAuthUser({
      isAnonymous: false,
      emailVerified: false,
      providerData: [{ providerId: 'google.com' }],
    }),
    false
  );
  assert.equal(
    isGoogleAuthUser({
      isAnonymous: false,
      emailVerified: true,
      providerData: [{ providerId: 'google.com' }],
    }),
    true
  );
});

test('mergeAccountProgression never resurrects spent points across cloud/local sync', () => {
  const localAfterBuy = { scorePoints: 100, accountLevel: 2, totalScoreSpent: 500 };
  const olderCloud = { scorePoints: 600, accountLevel: 1, totalScoreSpent: 0 };

  const merged = mergeAccountProgression(localAfterBuy, olderCloud);
  assert.equal(merged.accountLevel, 2);
  assert.equal(merged.scorePoints, 100);
  assert.equal(merged.totalScoreSpent, 500);
});

test('selectTopLeaderboardRows ranks Google players by score, deduplicates uids, and returns strictly Top 10', () => {
  assert.equal(LEADERBOARD_TOP_LIMIT, 10);

  const sampleRows: LeaderboardRow[] = Array.from({ length: 15 }, (_, idx) => {
    const score = (idx + 1) * 1000;
    return {
      uid: `google_user_${idx + 1}`,
      displayName: `Hunter ${idx + 1}`,
      photoURL: '',
      bestScore: score,
      highestRound: (idx % 6) + 1,
      totalKills: score / 10,
      characterSkinId: 'default',
      equippedTitleId: null,
      scorePoints: score,
      accountLevel: 1 + (idx % 5),
      achievementsCount: idx % 8,
      developmentScore: idx * 300,
      rankingScore: score + idx * 300,
    };
  });

  // Add a lower-scoring duplicate for the #1 player to verify deduplication keeps the higher score
  sampleRows.push({
    ...sampleRows[14],
    rankingScore: 500,
    scorePoints: 500,
  });

  const top10 = selectTopLeaderboardRows(sampleRows);
  assert.equal(top10.length, 10);
  assert.equal(top10[0].uid, 'google_user_15');
  assert.equal(top10[9].uid, 'google_user_6');
  for (let i = 1; i < top10.length; i++) {
    assert.ok(
      top10[i - 1].rankingScore >= top10[i].rankingScore,
      'Top 10 leaderboard must be strictly ordered descending by rankingScore'
    );
  }
});

test('sortAllLeaderboardRows keeps EVERY deduplicated Google player without a Top-10 cap', () => {
  const sampleRows: LeaderboardRow[] = Array.from({ length: 18 }, (_, idx) => {
    const score = idx * 750; // includes a brand-new 0-score Google user at idx=0
    return {
      uid: `google_all_${idx + 1}`,
      displayName: `Oyuncu ${idx + 1}`,
      photoURL: '',
      bestScore: score,
      highestRound: 1 + (idx % 7),
      totalKills: idx * 20,
      characterSkinId: 'default',
      equippedTitleId: null,
      scorePoints: score,
      accountLevel: 1 + (idx % 4),
      achievementsCount: idx % 5,
      developmentScore: idx * 200,
      rankingScore: score + idx * 200,
    };
  });

  // Duplicate with lower score should be deduplicated while all 18 unique users remain
  sampleRows.push({ ...sampleRows[5], rankingScore: 10 });

  const allSorted = sortAllLeaderboardRows(sampleRows);
  assert.equal(allSorted.length, 18);
  assert.equal(allSorted[0].uid, 'google_all_18');
  assert.equal(allSorted[17].uid, 'google_all_1');
  for (let i = 1; i < allSorted.length; i++) {
    assert.ok(allSorted[i - 1].rankingScore >= allSorted[i].rankingScore);
  }
});

test('mapDocToLeaderboardRow computes rankingScore for legacy Google docs and brand-new 0-score players', () => {
  // Legacy doc missing rankingScore / developmentScore / scorePoints
  const legacy = mapDocToLeaderboardRow('legacy_uid', {
    displayName: 'Eski Avcı',
    bestScore: 4200,
    highestRound: 5,
    totalKills: 180,
    accountLevel: 3,
    achievementsCount: 4,
  });
  assert.equal(legacy.uid, 'legacy_uid');
  assert.equal(legacy.scorePoints, 4200);
  assert.ok(legacy.developmentScore > 0);
  const expectedLegacy = computeLeaderboardRanking({
    scorePoints: 4200,
    achievementsCount: 4,
    accountLevel: 3,
    highestRound: 5,
    unlockedMapsCount: 1,
  });
  assert.equal(legacy.rankingScore, expectedLegacy.rankingScore);

  // Brand-new Google user with 0 score still gets a valid row with computed rankingScore
  const newcomer = mapDocToLeaderboardRow('new_google_uid', {
    displayName: 'Yeni Avcı',
    bestScore: 0,
    highestRound: 1,
    totalKills: 0,
  });
  assert.equal(newcomer.uid, 'new_google_uid');
  assert.equal(newcomer.accountLevel, 1);
  assert.equal(newcomer.rankingScore, 0);
});

