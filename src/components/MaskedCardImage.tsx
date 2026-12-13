import type { Card } from '../types/card';
import type { MaskRegion } from '../types/quiz';
import { getCardImagePath } from '../utils/cardData';

interface MaskedCardImageProps {
  card: Card;
  masks: MaskRegion[];
  revealed: boolean;
  compact?: boolean;
}

export function MaskedCardImage({
  card,
  masks,
  revealed,
  compact = false,
}: MaskedCardImageProps) {
  const showCostMask = masks.includes('cost') && card.cost !== null;
  const showApDpMask =
    masks.includes('ap-dp') && card.ap !== null && card.dp !== null;
  const showNameMask = masks.includes('name');
  const showTextMask = masks.includes('text');
  const showNumberMask = masks.includes('number');

  return (
    <div className={`masked-card-frame ${compact ? 'compact' : ''}`}>
      <img
        className="masked-card-img"
        src={getCardImagePath(card.cardNumber)}
        alt={revealed ? card.cardName : 'マスクされたカード'}
        loading="eager"
      />

      {showCostMask && (
        <div
          className={`card-mask-overlay mask-cost ${revealed ? 'revealed' : ''}`}
          aria-hidden={revealed}
        >
          ?
        </div>
      )}

      {showApDpMask && (
        <div
          className={`card-mask-overlay mask-ap-dp ${revealed ? 'revealed' : ''}`}
          aria-hidden={revealed}
        >
          ? / ?
        </div>
      )}

      {showNameMask && (
        <div
          className={`card-mask-overlay mask-name ${revealed ? 'revealed' : ''}`}
          aria-hidden={revealed}
        >
          ???
        </div>
      )}

      {showTextMask && (
        <div
          className={`card-mask-overlay mask-text ${revealed ? 'revealed' : ''}`}
          aria-hidden={revealed}
        >
          {compact ? '効果封印中' : '効果テキスト封印中'}
        </div>
      )}

      {showNumberMask && (
        <div
          className={`card-mask-overlay mask-number ${revealed ? 'revealed' : ''}`}
          aria-hidden={revealed}
        >
          NO. ???
        </div>
      )}
    </div>
  );
}
