import type { Card } from '../types/card';
import { formatCardStats, getCardImagePath, normalizeCardText } from '../utils/cardData';

interface CardDetailModalProps {
  card: Card | null;
  onClose: () => void;
}

export function CardDetailModal({ card, onClose }: CardDetailModalProps) {
  if (!card) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <h2 className="section-title" style={{ margin: 0 }}>
            {card.cardName} ({card.cardNumber})
          </h2>
          <button type="button" className="btn-secondary" onClick={onClose}>
            閉じる
          </button>
        </div>

        <div className="modal-body">
          <img
            className="modal-card-img"
            src={getCardImagePath(card.cardNumber)}
            alt={card.cardName}
          />

          <div>
            <div className="tag-list">
              <span className="tag-chip">{card.cardType.value}</span>
              <span className="tag-chip">{card.rarity.value}</span>
              <span className="tag-chip">{formatCardStats(card)}</span>
              {card.tags.map((tag) => (
                <span key={tag.id} className="tag-chip">
                  {tag.value}
                </span>
              ))}
            </div>

            <div className="parchment-prompt" style={{ padding: 14, marginBottom: 14 }}>
              <div className="parchment-label">カードテキスト</div>
              <p className="parchment-text" style={{ fontSize: '0.9rem' }}>
                {normalizeCardText(card.text) || '（効果テキストなし）'}
              </p>
            </div>

            {card.products.length > 0 && (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                収録: {card.products.map((p) => p.value).join(' / ')}
              </p>
            )}

            {card.qas.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div className="field-label">関連公式Q&amp;A（{card.qas.length}件）</div>
                {card.qas.map((qa) => (
                  <div key={qa.id} className="qa-card">
                    <div className="qa-q">Q. {qa.question}</div>
                    <div className="qa-a">A. {qa.answer}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
