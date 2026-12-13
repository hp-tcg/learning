import type { Card } from '../types/card';
import type {
  MaskRegion,
  QuestionKind,
  QuizChoice,
  QuizFilter,
  QuizMode,
  QuizQuestion,
  StatTarget,
} from '../types/quiz';
import {
  filterCards,
  formatCardStats,
  maskSelfReferences,
  normalizeCardText,
} from './cardData';

export type RandomFn = () => number;

export function shuffle<T>(items: readonly T[], rng: RandomFn = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandom<T>(items: readonly T[], rng: RandomFn): T {
  return items[Math.floor(rng() * items.length)];
}

function parseCardNumber(cardNumber: string): { prefix: string; num: number } {
  const match = cardNumber.match(/^([A-Za-z0-9]+?)[-_]?(\d+)/);
  if (!match) return { prefix: cardNumber, num: 0 };
  return { prefix: match[1], num: Number(match[2]) };
}

/**
 * Computes similarity distance (smaller = closer) between target and candidate.
 * Prioritizes same cardName, then same cardType, close stats, and close cardNumber.
 */
export function computeCardDistance(target: Card, candidate: Card): number {
  let score = 0;

  if (candidate.cardName === target.cardName) {
    score -= 1000;
  }

  if (candidate.cardType.value !== target.cardType.value) {
    score += 500;
  }

  if (target.cost !== null && candidate.cost !== null) {
    score += Math.abs(target.cost - candidate.cost) * 10;
  } else if (target.cost !== candidate.cost) {
    score += 30;
  }

  if (target.ap !== null && candidate.ap !== null) {
    score += Math.abs(target.ap - candidate.ap) * 6;
  } else if (target.ap !== candidate.ap) {
    score += 20;
  }

  if (target.dp !== null && candidate.dp !== null) {
    score += Math.abs(target.dp - candidate.dp) * 6;
  } else if (target.dp !== candidate.dp) {
    score += 20;
  }

  const a = parseCardNumber(target.cardNumber);
  const b = parseCardNumber(candidate.cardNumber);
  if (a.prefix === b.prefix) {
    score += Math.min(Math.abs(a.num - b.num), 40);
  } else {
    score += 60;
  }

  return score;
}

function selectCloseDistractors(
  target: Card,
  pool: Card[],
  count: number,
  rng: RandomFn,
  filterFn: (c: Card) => boolean,
  signatureFn: (c: Card) => string,
  initialSignatures: string[],
): Card[] {
  const scored = pool
    .filter((c) => c.cardNumber !== target.cardNumber && filterFn(c))
    .map((card) => ({ card, distance: computeCardDistance(target, card) }))
    .sort((a, b) => a.distance - b.distance);

  const sameNameScored = scored.filter((s) => s.card.cardName === target.cardName);
  const otherScored = scored.filter((s) => s.card.cardName !== target.cardName);

  // Shuffle within a close window in each tier: same-name cards are always
  // tried first, then remaining slots are filled with closest stats/cardNumber.
  const sameNameWindow = shuffle(
    sameNameScored.slice(0, Math.min(sameNameScored.length, Math.max(count * 3, 9))).map((s) => s.card),
    rng,
  );
  const sameNameRest = sameNameScored.slice(sameNameWindow.length).map((s) => s.card);

  const otherWindowSize = Math.min(otherScored.length, Math.max(count * 3, 9));
  const otherWindow = shuffle(
    otherScored.slice(0, otherWindowSize).map((s) => s.card),
    rng,
  );
  const otherRest = otherScored.slice(otherWindowSize).map((s) => s.card);

  const orderedCandidates = [
    ...sameNameWindow,
    ...sameNameRest,
    ...otherWindow,
    ...otherRest,
  ];

  const selected: Card[] = [];
  const usedSignatures = new Set<string>(initialSignatures);

  for (const candidate of orderedCandidates) {
    if (selected.length >= count) break;
    const sig = signatureFn(candidate);
    if (usedSignatures.has(sig)) continue;
    usedSignatures.add(sig);
    selected.push(candidate);
  }

  return selected;
}

export function isEligibleForKind(card: Card, kind: QuestionKind): boolean {
  const text = normalizeCardText(card.text);
  switch (kind) {
    case 'effect-to-card':
    case 'card-to-effect':
      return text.length > 0;
    case 'masked-stats':
      return card.cost !== null || (card.ap !== null && card.dp !== null);
    case 'card-name':
      return card.cardName.trim().length > 0;
  }
}

function buildHintLines(card: Card, includeStats: boolean): string[] {
  const hints: string[] = [`種別: ${card.cardType.value}`];
  if (card.tags.length > 0) {
    hints.push(`特徴: ${card.tags.map((t) => t.value).join(' / ')}`);
  }
  if (includeStats) {
    hints.push(`ステータス: ${formatCardStats(card)}`);
  }
  if (card.products.length > 0) {
    hints.push(`収録: ${card.products[0].value}`);
  }
  return hints;
}

function buildEffectToCardQuestion(
  target: Card,
  distractorPool: Card[],
  rng: RandomFn,
  index: number,
): QuizQuestion {
  const targetText = normalizeCardText(target.text);
  const distractors = selectCloseDistractors(
    target,
    distractorPool,
    3,
    rng,
    (c) => {
      const txt = normalizeCardText(c.text);
      return txt !== '' && txt !== targetText;
    },
    (c) => `${c.cardName}::${normalizeCardText(c.text)}`,
    [`${target.cardName}::${targetText}`],
  );

  const allChoiceCards = shuffle([target, ...distractors], rng);
  const choices: QuizChoice[] = allChoiceCards.map((c) => ({
    id: c.cardNumber,
    label: c.cardName,
    subLabel: `${c.cardNumber} (${c.cardType.value})`,
    card: c,
    isCorrect: c.cardNumber === target.cardNumber,
  }));

  return {
    id: `q-${index}-${target.cardNumber}-effect-to-card`,
    kind: 'effect-to-card',
    inputType: 'choices',
    promptTitle: 'この効果を持つカードはどれ？',
    promptBody: maskSelfReferences(targetText, target),
    hintLines: buildHintLines(target, true),
    targetCard: target,
    masks: ['cost', 'ap-dp', 'name', 'text'],
    choices,
    explanation: `正解は「${target.cardName}」（${target.cardNumber} / ${formatCardStats(target)}）です。`,
  };
}

function buildMaskedStatsQuestion(
  target: Card,
  rng: RandomFn,
  index: number,
): QuizQuestion {
  const hasCost = target.cost !== null;
  const hasApDp = target.ap !== null && target.dp !== null;

  let statTarget: StatTarget;
  if (hasCost && hasApDp) {
    statTarget = rng() < 0.5 ? 'cost' : 'ap-dp';
  } else if (hasApDp) {
    statTarget = 'ap-dp';
  } else {
    statTarget = 'cost';
  }

  const promptTitle =
    statTarget === 'cost'
      ? `「${target.cardName}」のコストをバーで入力してください`
      : `「${target.cardName}」の AP / DP をバーで入力してください`;

  const targetText = normalizeCardText(target.text);

  return {
    id: `q-${index}-${target.cardNumber}-masked-stats-${statTarget}`,
    kind: 'masked-stats',
    inputType: 'slider',
    statPrompt:
      statTarget === 'cost'
        ? {
            target: 'cost',
            min: 0,
            max: 10,
            expectedCost: target.cost ?? 0,
          }
        : {
            target: 'ap-dp',
            min: 0,
            max: 10,
            expectedAp: target.ap ?? 0,
            expectedDp: target.dp ?? 0,
          },
    promptTitle,
    promptBody: targetText || '（効果テキストなし）',
    hintLines: buildHintLines(target, false),
    targetCard: target,
    masks: ['cost', 'ap-dp', 'number'],
    choices: [],
    explanation: `正解は ${
      statTarget === 'cost' ? `Cost ${target.cost}` : `AP ${target.ap} / DP ${target.dp}`
    }（${target.cardName} / ${target.cardNumber}）です。`,
  };
}

function buildCardToEffectQuestion(
  target: Card,
  distractorPool: Card[],
  rng: RandomFn,
  index: number,
): QuizQuestion {
  const targetText = normalizeCardText(target.text);
  const maskedTargetText = maskSelfReferences(targetText, target);

  const distractors = selectCloseDistractors(
    target,
    distractorPool,
    3,
    rng,
    (c) => {
      const txt = normalizeCardText(c.text);
      return txt !== '' && txt !== targetText;
    },
    (c) => maskSelfReferences(normalizeCardText(c.text), c),
    [maskedTargetText],
  );

  const allCards = shuffle([target, ...distractors], rng);
  const choices: QuizChoice[] = allCards.map((c) => ({
    id: c.cardNumber,
    label: maskSelfReferences(normalizeCardText(c.text), c),
    isCorrect: c.cardNumber === target.cardNumber,
  }));

  return {
    id: `q-${index}-${target.cardNumber}-card-to-effect`,
    kind: 'card-to-effect',
    inputType: 'choices',
    promptTitle: `「${target.cardName}」のカード効果はどれ？`,
    promptBody: `${target.cardType.value} ・ ${formatCardStats(target)}`,
    hintLines: buildHintLines(target, true),
    targetCard: target,
    masks: ['text', 'number'],
    choices,
    explanation: `正解は「${target.cardName}」（${target.cardNumber}）の効果です。`,
  };
}

function buildCardNameQuestion(
  target: Card,
  distractorPool: Card[],
  rng: RandomFn,
  index: number,
): QuizQuestion {
  const distractors = selectCloseDistractors(
    target,
    distractorPool,
    3,
    rng,
    (c) => c.cardName.trim() !== '' && c.cardName !== target.cardName,
    (c) => c.cardName,
    [target.cardName],
  );

  const allCards = shuffle([target, ...distractors], rng);
  const choices: QuizChoice[] = allCards.map((c) => ({
    id: c.cardNumber,
    label: c.cardName,
    subLabel: c.tags.length > 0 ? c.tags.map((t) => t.value).join(' / ') : c.cardType.value,
    isCorrect: c.cardNumber === target.cardNumber,
  }));

  const rawText = normalizeCardText(target.text);
  const leaksName = rawText.includes(target.cardName);
  const masks: MaskRegion[] = leaksName ? ['name', 'number', 'text'] : ['name', 'number'];

  return {
    id: `q-${index}-${target.cardNumber}-card-name`,
    kind: 'card-name',
    inputType: 'choices',
    promptTitle: 'このカードのカード名はどれ？',
    promptBody: leaksName ? maskSelfReferences(rawText, target) : rawText,
    hintLines: buildHintLines(target, true),
    targetCard: target,
    masks,
    choices,
    explanation: `正解は「${target.cardName}」（${target.cardNumber} / ${formatCardStats(target)}）です。`,
  };
}

export function generateQuizQuestions(
  allCards: Card[],
  mode: QuizMode,
  filter: QuizFilter,
  mistakeCardNumbers?: Set<string>,
  rng: RandomFn = Math.random,
): QuizQuestion[] {
  const filteredPool = filterCards(allCards, filter, mistakeCardNumbers);
  const globalPool = filterCards(allCards, { includeParallel: filter.includeParallel });
  const distractorPool = globalPool.length >= 10 ? globalPool : allCards;

  const kinds: QuestionKind[] =
    mode === 'mixed'
      ? ['effect-to-card', 'masked-stats', 'card-to-effect', 'card-name']
      : [mode];

  const eligiblePairs: Array<{ card: Card; kind: QuestionKind }> = [];

  for (const card of shuffle(filteredPool, rng)) {
    const validKinds = kinds.filter((k) => isEligibleForKind(card, k));
    if (validKinds.length === 0) continue;
    const chosenKind = pickRandom(validKinds, rng);
    eligiblePairs.push({ card, kind: chosenKind });
  }

  const count =
    filter.questionCount === 'ALL'
      ? eligiblePairs.length
      : Math.min(filter.questionCount, eligiblePairs.length);

  const selected = eligiblePairs.slice(0, count);

  return selected.map(({ card, kind }, index) => {
    switch (kind) {
      case 'effect-to-card':
        return buildEffectToCardQuestion(card, distractorPool, rng, index);
      case 'masked-stats':
        return buildMaskedStatsQuestion(card, rng, index);
      case 'card-to-effect':
        return buildCardToEffectQuestion(card, distractorPool, rng, index);
      case 'card-name':
        return buildCardNameQuestion(card, distractorPool, rng, index);
    }
  });
}
