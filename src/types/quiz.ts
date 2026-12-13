import type { Card } from './card';

export type QuizMode =
  | 'mixed'
  | 'effect-to-card'
  | 'masked-stats'
  | 'card-to-effect'
  | 'card-name';

export type QuestionKind = Exclude<QuizMode, 'mixed'>;

export type StatTarget = 'cost' | 'ap-dp';

export type MaskRegion = 'cost' | 'ap-dp' | 'text' | 'number' | 'name';

export type QuestionCountOption = 5 | 10 | 100 | 'ALL';

export interface QuizFilter {
  cardType: string;
  product: string;
  includeParallel: boolean;
  questionCount: QuestionCountOption;
  onlyMistakes: boolean;
}

export interface QuizChoice {
  id: string;
  label: string;
  subLabel?: string;
  card?: Card;
  isCorrect: boolean;
}

export interface SliderStatPrompt {
  target: StatTarget;
  min: number;
  max: number;
  expectedCost?: number;
  expectedAp?: number;
  expectedDp?: number;
}

export interface QuizQuestion {
  id: string;
  kind: QuestionKind;
  inputType: 'choices' | 'slider';
  statPrompt?: SliderStatPrompt;
  promptTitle: string;
  promptBody: string;
  hintLines: string[];
  targetCard: Card;
  masks: MaskRegion[];
  choices: QuizChoice[];
  explanation: string;
}

export interface CardRecord {
  wrongCount: number;
  correctCount: number;
  lastAnsweredAt: number;
}

export interface QuizProgress {
  records: Record<string, CardRecord>;
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
}

export interface QuizAnswerLog {
  question: QuizQuestion;
  userAnswerLabel: string;
  isCorrect: boolean;
}
