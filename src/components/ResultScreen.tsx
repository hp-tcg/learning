import type { Card } from '../types/card';
import type { QuizAnswerLog } from '../types/quiz';
import { getCardImagePath } from '../utils/cardData';

interface ResultScreenProps {
  logs: QuizAnswerLog[];
  onRetrySame: () => void;
  onRetryMistakes: () => void;
  onBackToSetup: () => void;
  onInspectCard: (card: Card) => void;
}

function getOwlRank(rate: number): { grade: string; label: string } {
  if (rate >= 90) return { grade: 'O', label: 'Outstanding（優）' };
  if (rate >= 70) return { grade: 'E', label: 'Exceeds Expectations（良）' };
  if (rate >= 50) return { grade: 'A', label: 'Acceptable（可）' };
  return { grade: 'P', label: 'Poor（もう少し！）' };
}

export function ResultScreen({
  logs,
  onRetrySame,
  onRetryMistakes,
  onBackToSetup,
  onInspectCard,
}: ResultScreenProps) {
  const correctCount = logs.filter((l) => l.isCorrect).length;
  const wrongCount = logs.length - correctCount;
  const rate = logs.length > 0 ? Math.round((correctCount / logs.length) * 100) : 0;
  const rank = getOwlRank(rate);

  return (
    <div className="panel">
      <div className="result-hero">
        <div className="owl-grade">{rank.grade}</div>
        <h2 className="section-title" style={{ justifyContent: 'center', fontSize: '1.4rem' }}>
          検定結果: {correctCount} / {logs.length} 問正解（{rate}%）
        </h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>O.W.L. 評価: {rank.label}</p>
      </div>

      <h3 className="section-title">解答ふりかえり（クリックでカード詳細）</h3>
      <div className="result-list">
        {logs.map((log, i) => (
          <button
            key={`${log.question.id}-${i}`}
            type="button"
            className={`result-item ${log.isCorrect ? '' : 'is-wrong'}`}
            onClick={() => onInspectCard(log.question.targetCard)}
            style={{ width: '100%', textAlign: 'left' }}
          >
            <img
              className="result-thumb"
              src={getCardImagePath(log.question.targetCard.cardNumber)}
              alt={log.question.targetCard.cardName}
            />
            <div className="result-item-main">
              <div style={{ fontWeight: 700 }}>
                {log.isCorrect ? '○' : '×'} 第{i + 1}問: {log.question.targetCard.cardName}（
                {log.question.targetCard.cardNumber}）
              </div>
              {!log.isCorrect && (
                <div style={{ fontSize: '0.82rem', color: '#ff9e9b' }}>
                  あなたの回答: {log.userAnswerLabel}
                </div>
              )}
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {log.question.explanation}
              </div>
            </div>
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
        {wrongCount > 0 && (
          <button type="button" className="btn-primary" onClick={onRetryMistakes}>
            間違えた{wrongCount}問だけ復習する
          </button>
        )}
        <button type="button" className="btn-secondary" onClick={onRetrySame}>
          同じ条件でもう一度
        </button>
        <button type="button" className="btn-secondary" onClick={onBackToSetup}>
          モード選択へ戻る
        </button>
      </div>
    </div>
  );
}
