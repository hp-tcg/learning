import { useMemo, useState } from 'react';
import type { Card } from '../types/card';
import {
  formatCardStats,
  getCardImagePath,
  normalizeCardText,
  type FilterOptions,
} from '../utils/cardData';

interface CardBrowserProps {
  cards: Card[];
  options: FilterOptions;
  weakCardNumbers: Set<string>;
  onInspectCard: (card: Card) => void;
}

export function CardBrowser({
  cards,
  options,
  weakCardNumbers,
  onInspectCard,
}: CardBrowserProps) {
  const [query, setQuery] = useState('');
  const [cardType, setCardType] = useState('ALL');
  const [product, setProduct] = useState('ALL');
  const [includeParallel, setIncludeParallel] = useState(false);
  const [onlyWeak, setOnlyWeak] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((card) => {
      if (!includeParallel && card.parallel) return false;
      if (cardType !== 'ALL' && card.cardType.value !== cardType) return false;
      if (product !== 'ALL' && !card.products.some((p) => p.value === product)) return false;
      if (onlyWeak && !weakCardNumbers.has(card.cardNumber)) return false;
      if (!q) return true;
      const haystack = [
        card.cardName,
        card.cardNumber,
        normalizeCardText(card.text),
        ...card.tags.map((t) => t.value),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [cards, query, cardType, product, includeParallel, onlyWeak, weakCardNumbers]);

  return (
    <div className="panel">
      <h2 className="section-title">カード図鑑 ＆ テキスト検索</h2>

      <div className="filter-grid">
        <label className="field">
          <span className="field-label">キーワード検索（名前・効果・番号・特徴）</span>
          <input
            type="text"
            className="text-input"
            placeholder="例: ダンブルドア / グリフィンドール / 01-001"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">カードタイプ</span>
          <select
            className="select-input"
            value={cardType}
            onChange={(e) => setCardType(e.target.value)}
          >
            <option value="ALL">すべて</option>
            {options.cardTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">収録弾・商品</span>
          <select
            className="select-input"
            value={product}
            onChange={(e) => setProduct(e.target.value)}
          >
            <option value="ALL">すべて</option>
            {options.products.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="toggle-row" style={{ marginBottom: 8 }}>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={includeParallel}
            onChange={(e) => setIncludeParallel(e.target.checked)}
          />
          パラレル版を含める
        </label>
        <label className={`checkbox-label ${weakCardNumbers.size === 0 ? 'disabled' : ''}`}>
          <input
            type="checkbox"
            checked={onlyWeak && weakCardNumbers.size > 0}
            disabled={weakCardNumbers.size === 0}
            onChange={(e) => setOnlyWeak(e.target.checked)}
          />
          要復習のみ（{weakCardNumbers.size}枚）
        </label>
        <span style={{ marginLeft: 'auto', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          表示中: <strong>{filtered.length}</strong>枚
        </span>
      </div>

      <div className="browser-grid">
        {filtered.map((card) => (
          <button
            key={card.cardNumber}
            type="button"
            className="browser-card"
            onClick={() => onInspectCard(card)}
          >
            <img
              src={getCardImagePath(card.cardNumber)}
              alt={card.cardName}
              loading="lazy"
            />
            <div className="browser-card-name">{card.cardName}</div>
            <div className="browser-card-meta">
              {card.cardNumber} ・ {formatCardStats(card)}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
