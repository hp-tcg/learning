import { useCallback, useEffect, useState } from 'react';
import type { Card } from '../types/card';
import type { QuestionKind, QuizChoice, QuizQuestion } from '../types/quiz';
import { MaskedCardImage } from './MaskedCardImage';

interface QuizScreenProps {
  questions: QuizQuestion[];
  currentIndex: number;
  streak: number;
  answeredState: {
    userAnswerLabel: string;
    selectedChoiceId?: string;
    isCorrect: boolean;
  } | null;
  onSelectChoice: (choice: QuizChoice) => void;
  onSubmitSlider: (userAnswerLabel: string, isCorrect: boolean) => void;
  onNext: () => void;
  onAbort: () => void;
  onInspectCard: (card: Card) => void;
}

const KIND_LABELS: Record<QuestionKind, string> = {
  'effect-to-card': '効果テキスト → カード当て',
  'masked-stats': '画像マスク → Cost / AP・DP当て（バー入力）',
  'card-to-effect': 'カード画像 → 効果当て',
  'card-name': 'カード画像 → カード名当て',
};

interface StatSliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  disabled: boolean;
  onChange: (next: number) => void;
}

function StatSliderControl({
  label,
  value,
  min,
  max,
  disabled,
  onChange,
}: StatSliderControlProps) {
  const ticks: number[] = [];
  for (let i = min; i <= max; i++) {
    ticks.push(i);
  }

  return (
    <div className="stat-slider-block">
      <div className="stat-slider-header">
        <span className="stat-slider-name">{label}</span>
        <span className="stat-slider-readout">{value}</span>
      </div>

      <div className="stat-slider-controls">
        <button
          type="button"
          className="stat-stepper-btn"
          aria-label={`${label}を1減らす`}
          disabled={disabled || value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          −
        </button>

        <div className="stat-range-wrap">
          <input
            type="range"
            className="stat-range-input"
            aria-label={label}
            min={min}
            max={max}
            step={1}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(Number(e.target.value))}
          />
          <div className="slider-ticks" aria-hidden="true">
            {ticks.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="stat-stepper-btn"
          aria-label={`${label}を1増やす`}
          disabled={disabled || value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          ＋
        </button>
      </div>
    </div>
  );
}

export function QuizScreen({
  questions,
  currentIndex,
  streak,
  answeredState,
  onSelectChoice,
  onSubmitSlider,
  onNext,
  onAbort,
  onInspectCard,
}: QuizScreenProps) {
  const [showHint, setShowHint] = useState(false);
  const question = questions[currentIndex];
  const isAnswered = answeredState !== null;
  const isCorrect = answeredState?.isCorrect ?? false;

  const [costValue, setCostValue] = useState(5);
  const [apValue, setApValue] = useState(5);
  const [dpValue, setDpValue] = useState(5);

  useEffect(() => {
    setShowHint(false);
    setCostValue(5);
    setApValue(5);
    setDpValue(5);
  }, [question.id]);

  const handleConfirmSlider = useCallback(() => {
    if (isAnswered || question.inputType !== 'slider' || !question.statPrompt) return;
    const prompt = question.statPrompt;

    if (prompt.target === 'cost') {
      const ok = costValue === prompt.expectedCost;
      onSubmitSlider(`Cost ${costValue}`, ok);
    } else {
      const ok = apValue === prompt.expectedAp && dpValue === prompt.expectedDp;
      onSubmitSlider(`AP ${apValue} / DP ${dpValue}`, ok);
    }
  }, [isAnswered, question, costValue, apValue, dpValue, onSubmitSlider]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLSelectElement) {
        return;
      }
      if (!isAnswered) {
        if (question.inputType === 'choices') {
          const keyIndex = ['1', '2', '3', '4'].indexOf(e.key);
          if (keyIndex !== -1 && question.choices[keyIndex]) {
            e.preventDefault();
            onSelectChoice(question.choices[keyIndex]);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          handleConfirmSlider();
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAnswered, question, onSelectChoice, handleConfirmSlider, onNext]);

  const progressPct = Math.round(((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100);
  const isLast = currentIndex + 1 >= questions.length;
  const isTwoCol =
    question.kind === 'effect-to-card' || question.kind === 'card-name';

  return (
    <div className="panel">
      <div className="quiz-topbar">
        <div className="progress-wrap">
          <div className="progress-meta">
            <span>
              第 {currentIndex + 1} / {questions.length} 問
            </span>
            <span>{progressPct}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <span className="streak-badge">連続正解: {streak}</span>

        <button type="button" className="btn-secondary" onClick={onAbort}>
          中断する
        </button>
      </div>

      <div className="quiz-layout">
        <div className="card-stage">
          {question.kind === 'effect-to-card' ? (
            isAnswered ? (
              <MaskedCardImage card={question.targetCard} masks={[]} revealed />
            ) : (
              <div className="parchment-prompt">
                <div className="parchment-label">効果テキスト</div>
                <p className="parchment-text">{question.promptBody}</p>
              </div>
            )
          ) : (
            <MaskedCardImage
              key={question.id}
              card={question.targetCard}
              masks={question.masks}
              revealed={isAnswered}
            />
          )}

          {!isAnswered && (
            <button
              type="button"
              className="btn-secondary"
              style={{ width: '100%', fontSize: '0.84rem' }}
              onClick={() => setShowHint((prev) => !prev)}
            >
              {showHint ? 'ヒントを隠す' : 'ヒントを見る（種別・特徴・収録弾）'}
            </button>
          )}

          {(showHint || isAnswered) && (
            <div className="hint-box">
              <strong>カード情報</strong>
              <ul>
                {question.hintLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div>
          <div className="question-header">
            <span className="kind-chip">{KIND_LABELS[question.kind]}</span>
            <h2 className="question-title">{question.promptTitle}</h2>
            {question.kind === 'effect-to-card' && isAnswered && (
              <p className="question-sub">{question.promptBody}</p>
            )}
          </div>

          {question.kind === 'card-name' &&
            question.masks.includes('text') &&
            question.promptBody && (
              <div
                className="parchment-prompt"
                style={{ padding: 14, marginBottom: 14 }}
              >
                <div className="parchment-label">カード効果（カード名伏せ）</div>
                <p className="parchment-text" style={{ fontSize: '0.9rem' }}>
                  {question.promptBody}
                </p>
              </div>
            )}

          {question.inputType === 'slider' && question.statPrompt ? (
            <div className="slider-panel">
              {question.statPrompt.target === 'cost' ? (
                <StatSliderControl
                  label="Cost（コスト）"
                  value={costValue}
                  min={question.statPrompt.min}
                  max={question.statPrompt.max}
                  disabled={isAnswered}
                  onChange={setCostValue}
                />
              ) : (
                <>
                  <StatSliderControl
                    label="AP（攻撃力）"
                    value={apValue}
                    min={question.statPrompt.min}
                    max={question.statPrompt.max}
                    disabled={isAnswered}
                    onChange={setApValue}
                  />
                  <StatSliderControl
                    label="DP（防御力）"
                    value={dpValue}
                    min={question.statPrompt.min}
                    max={question.statPrompt.max}
                    disabled={isAnswered}
                    onChange={setDpValue}
                  />
                </>
              )}

              {!isAnswered && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleConfirmSlider}
                >
                  この数値で回答する<span className="kbd-hint"> (Enter)</span>
                </button>
              )}
            </div>
          ) : (
            <div
              className={`choices-grid ${isTwoCol ? 'two-col' : ''} ${
                question.kind === 'effect-to-card' ? 'card-grid' : ''
              }`}
            >
              {question.choices.map((choice, idx) => {
                let stateClass = '';
                if (isAnswered) {
                  if (choice.isCorrect) {
                    stateClass = 'correct';
                  } else if (choice.id === answeredState?.selectedChoiceId) {
                    stateClass = 'wrong';
                  } else {
                    stateClass = 'dimmed';
                  }
                }

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={isAnswered}
                    className={`choice-btn ${
                      question.kind === 'effect-to-card' ? 'card-choice' : ''
                    } ${stateClass}`}
                    onClick={() => onSelectChoice(choice)}
                  >
                    {question.kind === 'effect-to-card' && choice.card ? (
                      <>
                        <MaskedCardImage
                          key={`${question.id}-${choice.id}`}
                          card={choice.card}
                          masks={question.masks}
                          revealed={isAnswered}
                          compact
                        />
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', width: '100%' }}>
                          <span className="choice-key">{idx + 1}</span>
                          <div className="choice-content">
                            <div className="choice-label">
                              {isAnswered ? choice.label : `選択肢 ${idx + 1}`}
                            </div>
                            {isAnswered && choice.subLabel && (
                              <div className="choice-sub">{choice.subLabel}</div>
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="choice-key">{idx + 1}</span>
                        <div className="choice-content">
                          <div className="choice-label">{choice.label}</div>
                          {choice.subLabel && (
                            <div className="choice-sub">{choice.subLabel}</div>
                          )}
                        </div>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {isAnswered && (
            <div className={`feedback-box ${isCorrect ? 'is-correct' : 'is-wrong'}`}>
              <div className="feedback-status">{isCorrect ? '正解！' : '不正解…'}</div>
              {question.inputType === 'slider' && (
                <div style={{ fontSize: '0.9rem', marginBottom: 4 }}>
                  あなたの回答: <strong>{answeredState?.userAnswerLabel}</strong>
                </div>
              )}
              <div>{question.explanation}</div>
              <div className="feedback-actions">
                <button type="button" className="btn-primary" onClick={onNext}>
                  {isLast ? '結果を見る' : '次の問題へ'}
                  <span className="kbd-hint"> (Enter)</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onInspectCard(question.targetCard)}
                >
                  カード詳細・Q&amp;Aを見る
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
