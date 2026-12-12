// Yapay zekâ: Kolay (açgözlü, biraz rastgele) ve Normal (her hamleyi deneyip pozisyonu ölçer).
// DOM'a dokunmaz.
import { CONFIG } from './config.js';
import { getLegalActions, applyAction } from './rules.js';
import { N, income, countTiles, isFrontier, homeIndex } from './board.js';

const MID = (N - 1) / 2;

// Merkeze yakınlık bonusu: merkezde 1, köşede 0
function centerBonus(row, col) {
  const dist = Math.abs(row - MID) + Math.abs(col - MID);
  return (MID * 2 - dist) / (MID * 2);
}

// Kolay: puan = (değer * 2 + merkez bonusu) / maliyet, kardan adam dikmez
function chooseEasy(state, rng) {
  const { valueWeight, centerWeight, attackBonus, randomness } = CONFIG.ai.easy;
  let best = null;
  let bestScore = 0;
  for (const action of getLegalActions(state)) {
    if (action.type === 'build') continue;
    const tiles = action.type === 'roll' ? action.path : [action.row * N + action.col];
    const gain = tiles.reduce((sum, i) => {
      const value = state.board[i].value;
      return sum + value * valueWeight + centerBonus(Math.floor(i / N), i % N) * centerWeight;
    }, 0);
    let score = gain / action.cost;
    if (action.type === 'attack') score *= attackBonus;
    score *= 1 - randomness / 2 + rng() * randomness;
    if (score > bestScore) { best = action; bestScore = score; }
  }
  return best;
}

// Normal için pozisyon değerlendirmesi: gelir farkı, kare farkı, elde kar, sınır savunması
export function evaluate(state, me) {
  const w = CONFIG.ai.normal;
  const opp = 1 - me;
  if (state.winner) {
    if (state.winner.player === me) return 1e6;
    if (state.winner.player === opp) return -1e6;
  }
  let defense = 0;
  state.board.forEach((tile, i) => {
    if (tile.owner !== me || tile.snowman === 0) return;
    if (isFrontier(state, i, me)) defense += tile.snowman * (tile.value + 1);
  });
  // Kale rakibe komşuysa korumasızlık cezası; her kardan adam cezayı azaltır
  const home = homeIndex(me);
  const homeThreat = state.board[home].owner === me && isFrontier(state, home, me)
    ? state.board[home].snowman * 2 - 2 : 0;
  return w.income * income(state, me)
    - w.oppIncome * income(state, opp)
    + w.tiles * (countTiles(state, me) - countTiles(state, opp))
    + w.snow * state.players[me].snow
    + w.defense * defense
    + w.homeGuard * homeThreat;
}

// Normal: her yasal eylemi kopya durumda dener, değerlendirmeyi en çok artıranı seçer
function chooseNormal(state) {
  const me = state.turn;
  const base = evaluate(state, me);
  let best = null;
  let bestGain = CONFIG.ai.normal.minGain;
  for (const action of getLegalActions(state)) {
    const trial = JSON.parse(JSON.stringify(state)); // durum düz nesne, her tarayıcıda çalışır
    if (!applyAction(trial, action)) continue;
    const gain = evaluate(trial, me) - base;
    if (gain > bestGain) { best = action; bestGain = gain; }
  }
  return best;
}

// Sıradaki oyuncu için en iyi eylem; yapacak bir şey yoksa null
export function chooseAction(state, rng = Math.random) {
  return state.difficulty === 'easy' ? chooseEasy(state, rng) : chooseNormal(state);
}
