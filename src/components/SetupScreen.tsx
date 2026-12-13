import type {
  QuestionCountOption,
  QuizFilter,
  QuizMode,
  QuizProgress,
} from '../types/quiz';
import type { FilterOptions } from '../utils/cardData';

interface SetupScreenProps {
  mode: QuizMode;
  onModeChange: (mode: QuizMode) => void;
  filter: QuizFilter;
  onFilterChange: (next: QuizFilter) => void;
  options: FilterOptions;
  totalPoolCount: number;
  eligibleCount: number;
  weakCount: number;
  progress: QuizProgress;
  onStart: () => void;
  onResetProgress: () => void;
}

const MODE_ITEMS: Array<{
  id: QuizMode;
  badge: string;
  title: string;
  desc: string;
}> = [
  {
    id: 'mixed',
    badge: 'RECOMMENDED',
    title: 'ミックス検定',
    desc: '「効果・カード当て」「コスト・AP/DP（バー入力）」「カード名当て」をランダム出題します。',
  },
  {
    id: 'effect-to-card',
    badge: 'MODE 1',
    title: '効果テキスト → カード当て',
    desc: '効果文から該当カードを4択で選びます。同名カードや近い番号・ステータスのカードが選択肢に出ます。',
  },
  {
    id: 'masked-stats',
    badge: 'MODE 2',
    title: '画像マスク → Cost・AP/DP当て',
    desc: 'カードの数値部分を封印し、スライダーバーで Cost や AP / DP を直接入力します。',
  },
  {
    id: 'card-to-effect',
    badge: 'MODE 3',
    title: 'カード画像 → 効果当て',
    desc: '効果欄を封印したカードを見て、同名や近いカードの紛らわしい効果から正解を選びます。',
  },
  {
    id: 'card-name',
    badge: 'MODE 4',
    title: 'カード名当て',
    desc: 'カード名と番号を封印したカード画像・効果ヒントから、正しいカード名を4択で当てます。',
  },
];

function parseQuestionCount(raw: string): QuestionCountOption {
  if (raw === 'ALL') return 'ALL';
  const num = Number(raw);
  if (num === 5 || num === 10 || num === 100) return num;
  return 10;
}

export function SetupScreen({
  mode,
  onModeChange,
  filter,
  onFilterChange,
  options,
  totalPoolCount,
  eligibleCount,
  weakCount,
  progress,
  onStart,
  onResetProgress,
}: SetupScreenProps) {
  const accuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  const actualQuestionCount =
    filter.questionCount === 'ALL'
      ? eligibleCount
      : Math.min(filter.questionCount, eligibleCount);

  return (
    <div className="panel">
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">通算回答数</div>
          <div className="stat-value">{progress.totalAnswered}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">通算正答率</div>
          <div className="stat-value">{accuracy}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">最高連続正解</div>
          <div className="stat-value">{progress.bestStreak}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">要復習カード</div>
          <div className="stat-value">{weakCount}</div>
        </div>
      </div>

      <h2 className="section-title">1. クイズモードを選択</h2>
      <div className="mode-grid">
        {MODE_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`mode-card ${mode === item.id ? 'selected' : ''}`}
            onClick={() => onModeChange(item.id)}
          >
            <span className="mode-badge">{item.badge}</span>
            <span className="mode-title">{item.title}</span>
            <span className="mode-desc">{item.desc}</span>
          </button>
        ))}
      </div>

      <h2 className="section-title">2. 出題範囲・設定</h2>
      <div className="filter-grid">
        <label className="field">
          <span className="field-label">カードタイプ</span>
          <select
            className="select-input"
            value={filter.cardType}
            onChange={(e) => onFilterChange({ ...filter, cardType: e.target.value })}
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
            value={filter.product}
            onChange={(e) => onFilterChange({ ...filter, product: e.target.value })}
          >
            <option value="ALL">すべて</option>
            {options.products.map((product) => (
              <option key={product} value={product}>
                {product}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">出題数</span>
          <select
            className="select-input"
            value={String(filter.questionCount)}
            onChange={(e) =>
              onFilterChange({
                ...filter,
                questionCount: parseQuestionCount(e.target.value),
              })
            }
          >
            <option value="5">5問</option>
            <option value="10">10問</option>
            <option value="100">100問</option>
            <option value="ALL">すべてのカード</option>
          </select>
        </label>
      </div>

      <div className="toggle-row">
        <label className={`checkbox-label ${weakCount === 0 ? 'disabled' : ''}`}>
          <input
            type="checkbox"
            checked={filter.onlyMistakes && weakCount > 0}
            disabled={weakCount === 0}
            onChange={(e) =>
              onFilterChange({ ...filter, onlyMistakes: e.target.checked })
            }
          />
          要復習カードのみ出題（{weakCount}枚）
        </label>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={filter.includeParallel}
            onChange={(e) =>
              onFilterChange({ ...filter, includeParallel: e.target.checked })
            }
          />
          パラレル版カードを含める
        </label>

        {progress.totalAnswered > 0 && (
          <button
            type="button"
            className="btn-secondary"
            style={{ marginLeft: 'auto', fontSize: '0.8rem', padding: '6px 12px' }}
            onClick={onResetProgress}
          >
            学習記録をリセット
          </button>
        )}
      </div>

      <div className="start-bar">
        <div className="pool-info">
          条件一致カード: <strong>{totalPoolCount}枚</strong>（出題可能:{' '}
          <strong>{eligibleCount}問</strong> / 今回の出題:{' '}
          <strong>{actualQuestionCount}問</strong>）
        </div>
        <button
          type="button"
          className="btn-primary"
          disabled={eligibleCount === 0}
          onClick={onStart}
        >
          検定スタート
        </button>
      </div>
    </div>
  );
}
