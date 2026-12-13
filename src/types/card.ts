export interface NamedValue {
  id: number;
  value: string;
}

export interface CardQA {
  id: number;
  question: string;
  answer: string;
  updatedAt: string;
}

export interface Card {
  id: number;
  cardNumber: string;
  cardName: string;
  cardType: NamedValue;
  rarity: NamedValue;
  cost: number | null;
  mp: number | null;
  ap: number | null;
  dp: number | null;
  text: string | null;
  parallel: boolean;
  canAddToDeck: boolean;
  tags: NamedValue[];
  specialIcons: NamedValue[];
  products: NamedValue[];
  qas: CardQA[];
  imageUrl: string;
}
