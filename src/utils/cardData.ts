import type { Card } from '../types/card';
import type { QuizFilter } from '../types/quiz';

export function getCardImagePath(cardNumber: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}images/${encodeURIComponent(cardNumber)}.png`;
}

export function normalizeCardText(text: string | null | undefined): string {
  if (!text) return '';
  return text.replace(/\r\n/g, '\n').trim();
}

export function maskSelfReferences(text: string, card: Pick<Card, 'cardName' | 'cardNumber'>): string {
  let masked = normalizeCardText(text);
  if (card.cardName) {
    masked = masked.split(`「${card.cardName}」`).join('「[このカード]」');
    masked = masked.split(card.cardName).join('[このカード]');
  }
  if (card.cardNumber) {
    masked = masked.split(card.cardNumber).join('[番号]');
  }
  return masked;
}

export function formatCardStats(card: Card): string {
  const parts: string[] = [];
  if (card.cost !== null) parts.push(`Cost ${card.cost}`);
  if (card.ap !== null && card.dp !== null) parts.push(`AP ${card.ap} / DP ${card.dp}`);
  if (card.mp !== null) parts.push(`MP ${card.mp}`);
  return parts.length > 0 ? parts.join(' ・ ') : 'ステータスなし';
}

export function filterCards(
  cards: Card[],
  filter: Partial<QuizFilter>,
  mistakeCardNumbers?: Set<string>,
): Card[] {
  return cards.filter((card) => {
    if (!filter.includeParallel && card.parallel) {
      return false;
    }
    if (filter.cardType && filter.cardType !== 'ALL' && card.cardType.value !== filter.cardType) {
      return false;
    }
    if (
      filter.product &&
      filter.product !== 'ALL' &&
      !card.products.some((p) => p.value === filter.product)
    ) {
      return false;
    }
    if (filter.onlyMistakes && mistakeCardNumbers && !mistakeCardNumbers.has(card.cardNumber)) {
      return false;
    }
    return true;
  });
}

export interface FilterOptions {
  cardTypes: string[];
  products: string[];
  tags: string[];
}

export function extractFilterOptions(cards: Card[]): FilterOptions {
  const cardTypes = new Set<string>();
  const products = new Set<string>();
  const tags = new Set<string>();

  for (const card of cards) {
    cardTypes.add(card.cardType.value);
    for (const p of card.products) products.add(p.value);
    for (const t of card.tags) tags.add(t.value);
  }

  return {
    cardTypes: Array.from(cardTypes).sort(),
    products: Array.from(products),
    tags: Array.from(tags).sort(),
  };
}

export async function loadCards(): Promise<Card[]> {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const response = await fetch(`${normalizedBase}data/cards.json`);
  if (!response.ok) {
    throw new Error(`カードデータの読み込みに失敗しました (${response.status})`);
  }
  return (await response.json()) as Card[];
}
