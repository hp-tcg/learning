import { useEffect, useMemo, useState } from 'react';
import { CardBrowser } from './components/CardBrowser';
import { CardDetailModal } from './components/CardDetailModal';
import { QuizScreen } from './components/QuizScreen';
import { ResultScreen } from './components/ResultScreen';
import { SetupScreen } from './components/SetupScreen';
import type { Card } from './types/card';
import type {
  QuestionKind,
  QuizAnswerLog,
  QuizChoice,
  QuizFilter,
  QuizMode,
  QuizProgress,
  QuizQuestion,
} from './types/quiz';
import { extractFilterOptions, filterCards, loadCards } from './utils/cardData';
import { generateQuizQuestions, isEligibleForKind, shuffle } from './utils/quizGenerator';
import {
  clearProgress,
  getWeakCardNumbers,
  loadProgress,
  recordQuizResult,
} from './utils/storage';

type TabView = 'quiz' | 'browser';
type QuizPhase = 'setup' | 'playing' | 'result';

interface AnsweredState {
  userAnswerLabel: string;
  selectedChoiceId?: string;
  isCorrect: boolean;
}

const INITIAL_FILTER: QuizFilter = {
  cardType: 'ALL',
  product: 'ALL',
  includeParallel: false,
  questionCount: 10,
  onlyMistakes: false,
};

export default function App() {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<TabView>('quiz');
  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [mode, setMode] = useState<QuizMode>('mixed');
  const [filter, setFilter] = useState<QuizFilter>(INITIAL_FILTER);
  const [progress, setProgress] = useState<QuizProgress>(() => loadProgress());

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answeredState, setAnsweredState] = useState<AnsweredState | null>(null);
  const [streak, setStreak] = useState(0);
  const [logs, setLogs] = useState<QuizAnswerLog[]>([]);
  const [inspectedCard, setInspectedCard] = useState<Card | null>(null);

  useEffect(() => {
    let active = true;
    loadCards()
      .then((loaded) => {
        if (!active) return;
        setCards(loaded);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : '読み込みエラーが発生しました');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const options = useMemo(() => extractFilterOptions(cards), [cards]);
  const weakCardNumbers = useMemo(() => getWeakCardNumbers(progress), [progress]);

  const poolCards = useMemo(
    () => filterCards(cards, filter, weakCardNumbers),
    [cards, filter, weakCardNumbers],
  );

  const eligibleCount = useMemo(() => {
    const kinds: QuestionKind[] =
      mode === 'mixed'
        ? ['effect-to-card', 'masked-stats', 'card-to-effect', 'card-name']
        : [mode];
    return poolCards.filter((c) => kinds.some((k) => isEligibleForKind(c, k))).length;
  }, [poolCards, mode]);

  const startQuizWithQuestions = (generated: QuizQuestion[]) => {
    if (generated.length === 0) return;
    setQuestions(generated);
    setCurrentIndex(0);
    setAnsweredState(null);
    setStreak(0);
    setLogs([]);
    setPhase('playing');
    setTab('quiz');
  };

  const handleStart = () => {
    const generated = generateQuizQuestions(cards, mode, filter, weakCardNumbers);
    startQuizWithQuestions(generated);
  };

  const recordAnswer = (
    userAnswerLabel: string,
    isCorrect: boolean,
    selectedChoiceId?: string,
  ) => {
    if (answeredState !== null) return;
    const question = questions[currentIndex];
    setAnsweredState({ userAnswerLabel, selectedChoiceId, isCorrect });

    const nextStreak = isCorrect ? streak + 1 : 0;
    setStreak(nextStreak);

    setLogs((prev) => [
      ...prev,
      {
        question,
        userAnswerLabel,
        isCorrect,
      },
    ]);

    setProgress((prev) =>
      recordQuizResult(prev, question.targetCard.cardNumber, isCorrect, nextStreak),
    );
  };

  const handleSelectChoice = (choice: QuizChoice) => {
    recordAnswer(choice.label, choice.isCorrect, choice.id);
  };

  const handleSubmitSlider = (userAnswerLabel: string, isCorrect: boolean) => {
    recordAnswer(userAnswerLabel, isCorrect);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      setPhase('result');
    } else {
      setCurrentIndex((prev) => prev + 1);
      setAnsweredState(null);
    }
  };

  const handleRetryMistakes = () => {
    const wrongQuestions = shuffle(
      logs.filter((l) => !l.isCorrect).map((l) => l.question),
    );
    startQuizWithQuestions(wrongQuestions);
  };

  const handleResetProgress = () => {
    setProgress(clearProgress());
    setFilter((prev) => ({ ...prev, onlyMistakes: false }));
  };

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="brand">
          <div>
            <h1 className="brand-title">HP-TCG 魔法カード検定</h1>
            <p className="brand-sub">
              カード効果・カード名・コスト・AP/DP 学習クイズ（収録 {cards.length} 枚）
            </p>
          </div>
        </div>

        <nav className="header-nav" aria-label="メインナビゲーション">
          <button
            type="button"
            className={`nav-pill ${tab === 'quiz' ? 'active' : ''}`}
            onClick={() => setTab('quiz')}
          >
            クイズ検定
          </button>
          <button
            type="button"
            className={`nav-pill ${tab === 'browser' ? 'active' : ''}`}
            onClick={() => setTab('browser')}
          >
            カード図鑑
          </button>
        </nav>
      </header>

      {loading && (
        <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
          カードデータを読み込み中...
        </div>
      )}

      {error && (
        <div className="panel" style={{ borderColor: 'var(--wrong)', color: '#ff8e8b' }}>
          {error}
        </div>
      )}

      {!loading && !error && tab === 'quiz' && (
        <>
          {phase === 'setup' && (
            <SetupScreen
              mode={mode}
              onModeChange={setMode}
              filter={filter}
              onFilterChange={setFilter}
              options={options}
              totalPoolCount={poolCards.length}
              eligibleCount={eligibleCount}
              weakCount={weakCardNumbers.size}
              progress={progress}
              onStart={handleStart}
              onResetProgress={handleResetProgress}
            />
          )}

          {phase === 'playing' && questions[currentIndex] && (
            <QuizScreen
              questions={questions}
              currentIndex={currentIndex}
              streak={streak}
              answeredState={answeredState}
              onSelectChoice={handleSelectChoice}
              onSubmitSlider={handleSubmitSlider}
              onNext={handleNext}
              onAbort={() => setPhase('setup')}
              onInspectCard={setInspectedCard}
            />
          )}

          {phase === 'result' && (
            <ResultScreen
              logs={logs}
              onRetrySame={handleStart}
              onRetryMistakes={handleRetryMistakes}
              onBackToSetup={() => setPhase('setup')}
              onInspectCard={setInspectedCard}
            />
          )}
        </>
      )}

      {!loading && !error && tab === 'browser' && (
        <CardBrowser
          cards={cards}
          options={options}
          weakCardNumbers={weakCardNumbers}
          onInspectCard={setInspectedCard}
        />
      )}

      <CardDetailModal card={inspectedCard} onClose={() => setInspectedCard(null)} />
    </div>
  );
}
