import { describe, expect, it } from 'vitest';
import type { Card } from '../types/card';
import type { QuizFilter } from '../types/quiz';
import { filterCards, maskSelfReferences } from './cardData';
import { generateQuizQuestions } from './quizGenerator';

function makeCard(overrides: Partial<Card>): Card {
  return {
    id: 1,
    cardNumber: '01-001',
    cardName: 'テストカード',
    cardType: { id: 8, value: 'Character' },
    rarity: { id: 13, value: 'UR' },
    cost: 5,
    mp: null,
    ap: 5,
    dp: 5,
    text: '〔常時〕\nテスト効果テキスト。',
    parallel: false,
    canAddToDeck: true,
    tags: [{ id: 10, value: 'ホグワーツ' }],
    specialIcons: [],
    products: [{ id: 1, value: 'ブースターパック／第1弾' }],
    qas: [],
    imageUrl: 'https://example.com/01-001.png',
    ...overrides,
  };
}

const SAMPLE_CARDS: Card[] = [
  makeCard({
    id: 1,
    cardNumber: '01-001',
    cardName: 'アルバス・ダンブルドア',
    cost: 10,
    ap: 10,
    dp: 10,
    text: '〔常時〕\n自分がMagicカードをプレイした場合、活動状態になる。',
  }),
  makeCard({
    id: 2,
    cardNumber: '01-002',
    cardName: 'ルビウス・ハグリッド',
    cost: 9,
    ap: 9,
    dp: 9,
    text: '〔自動〕〔エントリー〕\n味方「ハリー・ポッター」のカード全てを、活動状態にする。',
  }),
  makeCard({
    id: 3,
    cardNumber: '01-003',
    cardName: 'ハリー・ポッター',
    cost: 5,
    ap: 6,
    dp: 6,
    text: '〔自動〕〔エントリー〕\nサポートフィールドのキャラをメインフィールドに移す。',
  }),
  makeCard({
    id: 4,
    cardNumber: '01-003a',
    cardName: 'ハリー・ポッター',
    cost: 5,
    ap: 6,
    dp: 6,
    parallel: true,
    text: '〔自動〕〔エントリー〕\nサポートフィールドのキャラをメインフィールドに移す。',
  }),
  makeCard({
    id: 5,
    cardNumber: '01-032',
    cardName: 'ウィンガーディアム・レヴィオーサ',
    cardType: { id: 10, value: 'Magic' },
    cost: 2,
    mp: 1,
    ap: null,
    dp: null,
    text: '〔使用〕〔決闘中〕\n決闘中の相手キャラ1枚までを、-3/-3する。',
  }),
  makeCard({
    id: 6,
    cardNumber: '02-076',
    cardName: '鍵鳥',
    cardType: { id: 12, value: 'Event' },
    cost: 2,
    mp: 1,
    ap: null,
    dp: null,
    text: '〔使用〕〔自分のメインフェイズ〕\nデッキの上から1枚を捨て札にする。そのカードが「鍵鳥」のカードだった場合、カードを2枚引く。',
  }),
];

const DEFAULT_FILTER: QuizFilter = {
  cardType: 'ALL',
  product: 'ALL',
  includeParallel: false,
  questionCount: 10,
  onlyMistakes: false,
};

describe('cardData helpers', () => {
  it('excludes parallel cards by default', () => {
    const filtered = filterCards(SAMPLE_CARDS, { includeParallel: false });
    expect(filtered.some((c) => c.parallel)).toBe(false);
    expect(filtered).toHaveLength(5);
  });

  it('masks self card names and card numbers in effect text', () => {
    const card = SAMPLE_CARDS[5];
    const masked = maskSelfReferences(card.text ?? '', card);
    expect(masked).not.toContain('鍵鳥');
    expect(masked).toContain('「[このカード]」');
  });
});

describe('generateQuizQuestions', () => {
  it('generates effect-to-card questions with 4 unique choices and 1 correct answer', () => {
    const questions = generateQuizQuestions(
      SAMPLE_CARDS,
      'effect-to-card',
      DEFAULT_FILTER,
      undefined,
      () => 0.42,
    );
    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.kind).toBe('effect-to-card');
      expect(q.inputType).toBe('choices');
      expect(q.choices).toHaveLength(4);
      expect(q.choices.filter((c) => c.isCorrect)).toHaveLength(1);
      const ids = new Set(q.choices.map((c) => c.id));
      expect(ids.size).toBe(4);
      expect(q.masks).toEqual(['cost', 'ap-dp', 'name', 'text']);
      expect(q.promptBody).not.toContain('[このカード]');
    }
  });

  it('prioritizes same-name cards as distractors in effect-to-card and card-to-effect', () => {
    const harryCards: Card[] = [
      makeCard({
        id: 10,
        cardNumber: '01-010',
        cardName: 'ハリー・ポッター',
        cost: 5,
        ap: 6,
        dp: 6,
        text: '効果A',
      }),
      makeCard({
        id: 11,
        cardNumber: '01-011',
        cardName: 'ハリー・ポッター',
        cost: 5,
        ap: 5,
        dp: 5,
        text: '効果B',
      }),
      makeCard({
        id: 12,
        cardNumber: '02-003',
        cardName: 'ハリー・ポッター',
        cost: 4,
        ap: 5,
        dp: 4,
        text: '効果C',
      }),
      makeCard({
        id: 13,
        cardNumber: '03-001',
        cardName: 'ハリー・ポッター',
        cost: 6,
        ap: 7,
        dp: 6,
        text: '効果D',
      }),
      makeCard({
        id: 20,
        cardNumber: '01-099',
        cardName: '別キャラ1',
        cost: 1,
        ap: 1,
        dp: 1,
        text: '効果E',
      }),
      makeCard({
        id: 21,
        cardNumber: '01-098',
        cardName: '別キャラ2',
        cost: 2,
        ap: 2,
        dp: 2,
        text: '効果F',
      }),
    ];

    const questions = generateQuizQuestions(
      harryCards,
      'effect-to-card',
      { ...DEFAULT_FILTER, questionCount: 'ALL' },
      undefined,
      () => 0.1,
    );
    const harryQuestion = questions.find(
      (q) => q.targetCard.cardNumber === '01-010',
    );
    expect(harryQuestion).toBeDefined();
    expect(
      harryQuestion?.choices.every((c) => c.card?.cardName === 'ハリー・ポッター'),
    ).toBe(true);
  });

  it('generates masked-stats questions using slider input with 0..10 bounds', () => {
    const questions = generateQuizQuestions(
      SAMPLE_CARDS,
      'masked-stats',
      DEFAULT_FILTER,
      undefined,
      () => 0.25,
    );
    expect(questions.length).toBe(5);
    for (const q of questions) {
      expect(q.kind).toBe('masked-stats');
      expect(q.inputType).toBe('slider');
      expect(q.statPrompt).toBeDefined();
      expect(q.statPrompt?.min).toBe(0);
      expect(q.statPrompt?.max).toBe(10);
      expect(q.choices).toHaveLength(0);
      expect(q.masks).toEqual(['cost', 'ap-dp', 'number']);
    }
  });

  it('generates card-to-effect questions masking the effect box', () => {
    const questions = generateQuizQuestions(
      SAMPLE_CARDS,
      'card-to-effect',
      DEFAULT_FILTER,
      undefined,
      () => 0.7,
    );
    expect(questions.length).toBe(5);
    for (const q of questions) {
      expect(q.kind).toBe('card-to-effect');
      expect(q.inputType).toBe('choices');
      expect(q.choices).toHaveLength(4);
      expect(q.choices.filter((c) => c.isCorrect)).toHaveLength(1);
      expect(q.masks).toContain('text');
      expect(q.choices.every((c) => !c.label.includes('[このカード]'))).toBe(true);
    }
  });

  it('generates card-name questions masking name, number, and leaking text', () => {
    const questions = generateQuizQuestions(
      SAMPLE_CARDS,
      'card-name',
      { ...DEFAULT_FILTER, questionCount: 'ALL' },
      undefined,
      () => 0.4,
    );
    expect(questions).toHaveLength(5);
    for (const q of questions) {
      expect(q.kind).toBe('card-name');
      expect(q.inputType).toBe('choices');
      expect(q.choices).toHaveLength(4);
      expect(q.choices.filter((c) => c.isCorrect)).toHaveLength(1);
      const uniqueNames = new Set(q.choices.map((c) => c.label));
      expect(uniqueNames.size).toBe(4);
      expect(q.masks).toContain('name');
      expect(q.masks).toContain('number');
    }

    const kagidoriQ = questions.find((q) => q.targetCard.cardNumber === '02-076');
    expect(kagidoriQ?.masks).toContain('text');
    expect(kagidoriQ?.promptBody).not.toContain('鍵鳥');
  });

  it('supports ALL and 100 questionCount options and handles small filtered pools', () => {
    const zeroCostCard = makeCard({
      id: 99,
      cardNumber: '02-099',
      cardName: 'ゼロコスト',
      cardType: { id: 12, value: 'Event' },
      cost: 0,
      ap: null,
      dp: null,
      text: '〔使用〕\nカードを1枚引く。',
    });
    const questionsAll = generateQuizQuestions(
      [...SAMPLE_CARDS, zeroCostCard],
      'mixed',
      { ...DEFAULT_FILTER, cardType: 'Event', questionCount: 'ALL' },
      undefined,
      () => 0.3,
    );
    expect(questionsAll.length).toBe(2);

    const questions100 = generateQuizQuestions(
      SAMPLE_CARDS,
      'card-name',
      { ...DEFAULT_FILTER, questionCount: 100 },
      undefined,
      () => 0.3,
    );
    expect(questions100.length).toBe(5);
  });
});
