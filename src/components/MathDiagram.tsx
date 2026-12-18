import type { DiagramId } from '../types';

interface MathDiagramProps {
  id: DiagramId;
}

const CAPTION_BY_ID: Record<DiagramId, string> = {
  'seq-limit': 'Геометрическая иллюстрация предела последовательности: все члены с n ≥ n₀ лежат в ε-окрестности точки a.',
  'inf-seq': 'Бесконечно большая последовательность: начиная с некоторого номера все члены лежат вне ε-окрестности нуля.',
  'func-limit': 'Предел функции в точке c: вертикальная δ-полоса (без x = c) отображается внутрь горизонтальной ε-полосы.',
  'unit-circle': 'Единичная окружность для неравенства sin x < x < tg x при x ∈ (0, π/2).',
  'tangent-diff': 'Геометрический смысл дифференциала: Δf = df + o(Δx) при Δx → 0.',
  'rolle-lagrange': 'Теорема Лагранжа: касательная в точке c параллельна секущей AB.',
  'convex-chord': 'Выпуклая функция: дуга графика между A₀ и A₁ лежит не выше хорды.',
  'darboux-sum': 'Верхняя и нижняя суммы Дарбу: вписанные и описанные прямоугольники на разбиении отрезка [a, b].',
  'wallis-hyperbola': 'К лемме Стирлинга: площадь под y = 1/x на [n, n+1] заключена между касательной и трапецией.',
  'removable-jump': 'Разрывы первого рода: устранимый разрыв (слева) и конечный скачок (справа).',
};

export function MathDiagram({ id }: MathDiagramProps) {
  return (
    <figure className="mt-4 rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] p-4">
      <div className="flex justify-center overflow-x-auto">
        {renderSvg(id)}
      </div>
      <figcaption className="mt-2.5 text-center text-xs text-[#5A6475] dark:text-[#8B949E] leading-snug">
        {CAPTION_BY_ID[id]}
      </figcaption>
    </figure>
  );
}

function renderSvg(id: DiagramId) {
  const strokeMain = 'stroke-[#141923] dark:stroke-[#E6EDF3]';
  const strokeMuted = 'stroke-[#8B949E] dark:stroke-[#5A6475]';
  const strokeAccent = 'stroke-[#1E40AF] dark:stroke-[#60A5FA]';
  const fillAccent = 'fill-[#1E40AF] dark:fill-[#60A5FA]';
  const fillAccentSoft = 'fill-[#1E40AF]/12 dark:fill-[#60A5FA]/15';
  const textMain = 'fill-[#141923] dark:fill-[#E6EDF3] text-[11px] font-sans';
  const textMuted = 'fill-[#5A6475] dark:fill-[#8B949E] text-[10px] font-sans';
  const textAccent = 'fill-[#1E40AF] dark:fill-[#60A5FA] text-[11px] font-medium font-sans';

  switch (id) {
    case 'seq-limit':
      return (
        <svg viewBox="0 0 360 110" className="w-full max-w-[380px] h-auto" role="img" aria-label={CAPTION_BY_ID[id]}>
          <rect x="118" y="34" width="164" height="32" rx="4" className={fillAccentSoft} />
          <line x1="20" y1="50" x2="342" y2="50" className={strokeMain} strokeWidth="1.4" />
          <polyline points="336,46 344,50 336,54" fill="none" className={strokeMain} strokeWidth="1.4" />
          <line x1="118" y1="30" x2="118" y2="70" className={strokeAccent} strokeWidth="1.4" strokeDasharray="3 3" />
          <line x1="200" y1="36" x2="200" y2="64" className={strokeMain} strokeWidth="1.6" />
          <line x1="282" y1="30" x2="282" y2="70" className={strokeAccent} strokeWidth="1.4" strokeDasharray="3 3" />
          <circle cx="52" cy="50" r="3.5" className="fill-[#5A6475] dark:fill-[#8B949E]" />
          <circle cx="88" cy="50" r="3.5" className="fill-[#5A6475] dark:fill-[#8B949E]" />
          <circle cx="152" cy="50" r="3.5" className={fillAccent} />
          <circle cx="176" cy="50" r="3.5" className={fillAccent} />
          <circle cx="222" cy="50" r="3.5" className={fillAccent} />
          <circle cx="248" cy="50" r="3.5" className={fillAccent} />
          <text x="48" y="40" className={textMuted}>a₁</text>
          <text x="82" y="40" className={textMuted}>a₂</text>
          <text x="103" y="84" className={textAccent}>a−ε</text>
          <text x="197" y="84" className={textMain}>a</text>
          <text x="268" y="84" className={textAccent}>a+ε</text>
          <text x="180" y="24" textAnchor="middle" className={textAccent}>U_ε(a)</text>
          <text x="342" y="66" className={textMuted}>x</text>
        </svg>
      );

    case 'inf-seq':
      return (
        <svg viewBox="0 0 360 110" className="w-full max-w-[380px] h-auto" role="img" aria-label={CAPTION_BY_ID[id]}>
          <rect x="20" y="34" width="102" height="32" rx="4" className={fillAccentSoft} />
          <rect x="238" y="34" width="100" height="32" rx="4" className={fillAccentSoft} />
          <line x1="20" y1="50" x2="342" y2="50" className={strokeMain} strokeWidth="1.4" />
          <polyline points="336,46 344,50 336,54" fill="none" className={strokeMain} strokeWidth="1.4" />
          <line x1="122" y1="28" x2="122" y2="72" className={strokeAccent} strokeWidth="1.4" strokeDasharray="3 3" />
          <line x1="180" y1="38" x2="180" y2="62" className={strokeMain} strokeWidth="1.5" />
          <line x1="238" y1="28" x2="238" y2="72" className={strokeAccent} strokeWidth="1.4" strokeDasharray="3 3" />
          <circle cx="54" cy="50" r="3.5" className={fillAccent} />
          <circle cx="88" cy="50" r="3.5" className={fillAccent} />
          <circle cx="156" cy="50" r="3.2" className="fill-[#5A6475] dark:fill-[#8B949E]" />
          <circle cx="272" cy="50" r="3.5" className={fillAccent} />
          <circle cx="308" cy="50" r="3.5" className={fillAccent} />
          <text x="112" y="86" className={textAccent}>−ε</text>
          <text x="177" y="86" className={textMain}>0</text>
          <text x="232" y="86" className={textAccent}>+ε</text>
          <text x="64" y="24" textAnchor="middle" className={textAccent}>aₙ ≤ −ε</text>
          <text x="290" y="24" textAnchor="middle" className={textAccent}>aₙ ≥ +ε</text>
        </svg>
      );

    case 'func-limit':
      return (
        <svg viewBox="0 0 340 185" className="w-full max-w-[360px] h-auto" role="img" aria-label={CAPTION_BY_ID[id]}>
          <rect x="44" y="64" width="270" height="44" className={fillAccentSoft} />
          <rect x="134" y="22" width="68" height="132" className={fillAccentSoft} />
          <line x1="44" y1="154" x2="318" y2="154" className={strokeMain} strokeWidth="1.4" />
          <line x1="44" y1="154" x2="44" y2="16" className={strokeMain} strokeWidth="1.4" />
          <line x1="44" y1="86" x2="314" y2="86" className={strokeMuted} strokeDasharray="4 4" strokeWidth="1" />
          <line x1="168" y1="154" x2="168" y2="26" className={strokeMuted} strokeDasharray="4 4" strokeWidth="1" />
          <line x1="134" y1="154" x2="134" y2="22" className={strokeAccent} strokeDasharray="3 3" strokeWidth="1.1" />
          <line x1="202" y1="154" x2="202" y2="22" className={strokeAccent} strokeDasharray="3 3" strokeWidth="1.1" />
          <path d="M 60 138 Q 140 94 282 40" fill="none" className={strokeMain} strokeWidth="2" />
          <circle cx="168" cy="86" r="4.5" className="fill-[#FFFFFF] dark:fill-[#0D1117] stroke-[#1E40AF] dark:stroke-[#60A5FA]" strokeWidth="2" />
          <circle cx="168" cy="40" r="3.5" className={fillAccent} />
          <text x="16" y="68" className={textAccent}>A+ε</text>
          <text x="26" y="90" className={textMain}>A</text>
          <text x="16" y="112" className={textAccent}>A−ε</text>
          <text x="122" y="170" className={textAccent}>c−δ</text>
          <text x="165" y="170" className={textMain}>c</text>
          <text x="192" y="170" className={textAccent}>c+δ</text>
          <text x="176" y="44" className={textMuted}>f(c)</text>
        </svg>
      );

    case 'unit-circle':
      return (
        <svg viewBox="0 0 260 205" className="w-full max-w-[280px] h-auto" role="img" aria-label={CAPTION_BY_ID[id]}>
          <line x1="25" y1="158" x2="235" y2="158" className={strokeMain} strokeWidth="1.3" />
          <line x1="88" y1="190" x2="88" y2="18" className={strokeMain} strokeWidth="1.3" />
          <circle cx="88" cy="158" r="106" fill="none" className={strokeMuted} strokeWidth="1.2" />
          {/* Triangle OAB */}
          <polygon points="88,158 194,158 158,79" className={fillAccentSoft} />
          {/* Tangent AD */}
          <line x1="194" y1="158" x2="194" y2="39" className={strokeAccent} strokeWidth="1.8" />
          <line x1="88" y1="158" x2="194" y2="39" className={strokeMain} strokeWidth="1.6" />
          <line x1="158" y1="79" x2="194" y2="158" className={strokeMain} strokeWidth="1.2" />
          <line x1="158" y1="79" x2="158" y2="158" className={strokeMuted} strokeDasharray="3 3" strokeWidth="1.2" />
          <path d="M 118 158 A 30 30 0 0 0 109 136" fill="none" className={strokeAccent} strokeWidth="1.5" />
          <text x="74" y="172" className={textMain}>O</text>
          <text x="198" y="172" className={textMain}>A(1,0)</text>
          <text x="148" y="72" className={textMain}>B</text>
          <text x="199" y="42" className={textAccent}>D</text>
          <text x="120" y="148" className={textAccent}>x</text>
          <text x="200" y="106" className={textAccent}>tg x</text>
          <text x="130" y="124" className={textMuted}>sin x</text>
        </svg>
      );

    case 'tangent-diff':
      return (
        <svg viewBox="0 0 340 190" className="w-full max-w-[360px] h-auto" role="img" aria-label={CAPTION_BY_ID[id]}>
          <line x1="34" y1="160" x2="318" y2="160" className={strokeMain} strokeWidth="1.4" />
          <line x1="34" y1="160" x2="34" y2="18" className={strokeMain} strokeWidth="1.4" />
          <path d="M 60 142 Q 168 128 282 34" fill="none" className={strokeMain} strokeWidth="2" />
          {/* Tangent at x=124, y=126 */}
          <line x1="60" y1="156" x2="278" y2="54" className={strokeAccent} strokeWidth="1.6" />
          {/* Dashed helpers */}
          <line x1="124" y1="160" x2="124" y2="126" className={strokeMuted} strokeDasharray="3 3" />
          <line x1="244" y1="160" x2="244" y2="66" className={strokeMuted} strokeDasharray="3 3" />
          <line x1="124" y1="126" x2="244" y2="126" className={strokeMuted} strokeDasharray="3 3" />
          {/* df segment */}
          <line x1="244" y1="126" x2="244" y2="70" className={strokeAccent} strokeWidth="2.8" />
          {/* o(Δx) segment */}
          <line x1="244" y1="70" x2="244" y2="60" className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="2.8" />
          <circle cx="124" cy="126" r="3.5" className={fillAccent} />
          <circle cx="244" cy="63" r="3.5" className="fill-[#141923] dark:fill-[#E6EDF3]" />
          <text x="120" y="176" className={textMain}>c</text>
          <text x="226" y="176" className={textMain}>c+Δx</text>
          <text x="176" y="140" className={textMuted}>Δx</text>
          <text x="252" y="102" className={textAccent}>df(c)</text>
          <text x="252" y="68" className="fill-amber-700 dark:fill-amber-400 text-[10px] font-sans">o(Δx)</text>
        </svg>
      );

    case 'rolle-lagrange':
      return (
        <svg viewBox="0 0 340 190" className="w-full max-w-[360px] h-auto" role="img" aria-label={CAPTION_BY_ID[id]}>
          <line x1="34" y1="160" x2="318" y2="160" className={strokeMain} strokeWidth="1.4" />
          <line x1="34" y1="160" x2="34" y2="18" className={strokeMain} strokeWidth="1.4" />
          {/* Curve */}
          <path d="M 70 132 Q 160 12 276 74" fill="none" className={strokeMain} strokeWidth="2" />
          {/* Secant AB */}
          <line x1="70" y1="132" x2="276" y2="74" className={strokeMuted} strokeDasharray="5 4" strokeWidth="1.5" />
          {/* Parallel tangent at c */}
          <line x1="100" y1="90" x2="232" y2="53" className={strokeAccent} strokeWidth="1.8" />
          <line x1="70" y1="160" x2="70" y2="132" className={strokeMuted} strokeDasharray="3 3" />
          <line x1="166" y1="160" x2="166" y2="71" className={strokeAccent} strokeDasharray="3 3" />
          <line x1="276" y1="160" x2="276" y2="74" className={strokeMuted} strokeDasharray="3 3" />
          <circle cx="70" cy="132" r="3.5" className="fill-[#141923] dark:fill-[#E6EDF3]" />
          <circle cx="166" cy="71" r="4" className={fillAccent} />
          <circle cx="276" cy="74" r="3.5" className="fill-[#141923] dark:fill-[#E6EDF3]" />
          <text x="66" y="176" className={textMain}>a</text>
          <text x="163" y="176" className={textAccent}>c</text>
          <text x="273" y="176" className={textMain}>b</text>
          <text x="58" y="128" className={textMuted}>A</text>
          <text x="282" y="74" className={textMuted}>B</text>
          <text x="166" y="36" textAnchor="middle" className={textAccent}>f′(c) ∥ AB</text>
        </svg>
      );

    case 'convex-chord':
      return (
        <svg viewBox="0 0 340 185" className="w-full max-w-[360px] h-auto" role="img" aria-label={CAPTION_BY_ID[id]}>
          <line x1="34" y1="156" x2="318" y2="156" className={strokeMain} strokeWidth="1.4" />
          <line x1="34" y1="156" x2="34" y2="18" className={strokeMain} strokeWidth="1.4" />
          {/* Convex curve */}
          <path d="M 60 112 Q 168 164 282 36" fill="none" className={strokeMain} strokeWidth="2" />
          {/* Chord */}
          <line x1="80" y1="122" x2="262" y2="57" className={strokeAccent} strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="184" y1="156" x2="184" y2="85" className={strokeMuted} strokeDasharray="3 3" />
          <circle cx="80" cy="122" r="3.5" className="fill-[#141923] dark:fill-[#E6EDF3]" />
          <circle cx="262" cy="57" r="3.5" className="fill-[#141923] dark:fill-[#E6EDF3]" />
          <circle cx="184" cy="85" r="3.5" className={fillAccent} />
          <circle cx="184" cy="116" r="3.5" className={fillAccent} />
          <text x="74" y="172" className={textMain}>x₀</text>
          <text x="178" y="172" className={textAccent}>x_τ</text>
          <text x="256" y="172" className={textMain}>x₁</text>
          <text x="192" y="83" className={textAccent}>y_τ</text>
          <text x="192" y="122" className={textMuted}>f(x_τ)</text>
        </svg>
      );

    case 'darboux-sum':
      return (
        <svg viewBox="0 0 340 185" className="w-full max-w-[360px] h-auto" role="img" aria-label={CAPTION_BY_ID[id]}>
          <line x1="34" y1="156" x2="318" y2="156" className={strokeMain} strokeWidth="1.4" />
          <line x1="34" y1="156" x2="34" y2="18" className={strokeMain} strokeWidth="1.4" />
          {/* Upper rectangles */}
          <rect x="64" y="102" width="52" height="54" className="fill-[#1E40AF]/10 dark:fill-[#60A5FA]/12 stroke-[#1E40AF]/50 dark:stroke-[#60A5FA]/50" strokeWidth="1" />
          <rect x="116" y="72" width="52" height="84" className="fill-[#1E40AF]/10 dark:fill-[#60A5FA]/12 stroke-[#1E40AF]/50 dark:stroke-[#60A5FA]/50" strokeWidth="1" />
          <rect x="168" y="52" width="52" height="104" className="fill-[#1E40AF]/10 dark:fill-[#60A5FA]/12 stroke-[#1E40AF]/50 dark:stroke-[#60A5FA]/50" strokeWidth="1" />
          <rect x="220" y="52" width="52" height="104" className="fill-[#1E40AF]/10 dark:fill-[#60A5FA]/12 stroke-[#1E40AF]/50 dark:stroke-[#60A5FA]/50" strokeWidth="1" />
          {/* Lower rectangles */}
          <rect x="64" y="122" width="52" height="34" className="fill-[#1E40AF]/22 dark:fill-[#60A5FA]/28" />
          <rect x="116" y="102" width="52" height="54" className="fill-[#1E40AF]/22 dark:fill-[#60A5FA]/28" />
          <rect x="168" y="72" width="52" height="84" className="fill-[#1E40AF]/22 dark:fill-[#60A5FA]/28" />
          <rect x="220" y="64" width="52" height="92" className="fill-[#1E40AF]/22 dark:fill-[#60A5FA]/28" />
          {/* Curve */}
          <path d="M 64 122 Q 168 40 272 64" fill="none" className={strokeMain} strokeWidth="2.2" />
          <text x="60" y="172" className={textMain}>a</text>
          <text x="268" y="172" className={textMain}>b</text>
          <text x="168" y="34" textAnchor="middle" className={textAccent}>σ ≤ I ≤ σ̄</text>
        </svg>
      );

    case 'wallis-hyperbola':
      return (
        <svg viewBox="0 0 340 190" className="w-full max-w-[360px] h-auto" role="img" aria-label={CAPTION_BY_ID[id]}>
          <line x1="34" y1="158" x2="318" y2="158" className={strokeMain} strokeWidth="1.4" />
          <line x1="34" y1="158" x2="34" y2="18" className={strokeMain} strokeWidth="1.4" />
          {/* Trapezoid ABCD */}
          <polygon points="88,158 88,46 258,108 258,158" className={fillAccentSoft} />
          {/* Tangent at midpoint x=173 */}
          <line x1="88" y1="62" x2="258" y2="112" className={strokeAccent} strokeWidth="1.8" />
          {/* Hyperbola curve */}
          <path d="M 68 24 Q 112 72 173 87 Q 230 100 296 114" fill="none" className={strokeMain} strokeWidth="2" />
          <line x1="88" y1="158" x2="88" y2="46" className={strokeMuted} strokeDasharray="3 3" />
          <line x1="173" y1="158" x2="173" y2="87" className={strokeAccent} strokeDasharray="3 3" />
          <line x1="258" y1="158" x2="258" y2="108" className={strokeMuted} strokeDasharray="3 3" />
          <text x="84" y="174" className={textMain}>n</text>
          <text x="155" y="174" className={textAccent}>n+0.5</text>
          <text x="248" y="174" className={textMain}>n+1</text>
          <text x="216" y="64" className={textMain}>y = 1/x</text>
        </svg>
      );

    case 'removable-jump':
      return (
        <svg viewBox="0 0 380 155" className="w-full max-w-[400px] h-auto" role="img" aria-label={CAPTION_BY_ID[id]}>
          {/* Left: removable */}
          <line x1="20" y1="126" x2="172" y2="126" className={strokeMain} strokeWidth="1.2" />
          <line x1="94" y1="140" x2="94" y2="18" className={strokeMain} strokeWidth="1.2" />
          <line x1="28" y1="84" x2="160" y2="84" className={strokeAccent} strokeWidth="2" />
          <circle cx="94" cy="84" r="4.5" className="fill-[#FFFFFF] dark:fill-[#0D1117] stroke-[#1E40AF] dark:stroke-[#60A5FA]" strokeWidth="2" />
          <circle cx="94" cy="40" r="3.8" className={fillAccent} />
          <text x="94" y="148" textAnchor="middle" className={textMuted}>Устранимый разрыв</text>

          {/* Right: jump */}
          <line x1="206" y1="126" x2="360" y2="126" className={strokeMain} strokeWidth="1.2" />
          <line x1="282" y1="140" x2="282" y2="18" className={strokeMain} strokeWidth="1.2" />
          <line x1="214" y1="100" x2="282" y2="100" className={strokeAccent} strokeWidth="2" />
          <line x1="282" y1="54" x2="348" y2="54" className={strokeAccent} strokeWidth="2" />
          <circle cx="282" cy="100" r="4.5" className="fill-[#FFFFFF] dark:fill-[#0D1117] stroke-[#1E40AF] dark:stroke-[#60A5FA]" strokeWidth="2" />
          <circle cx="282" cy="54" r="4.5" className="fill-[#FFFFFF] dark:fill-[#0D1117] stroke-[#1E40AF] dark:stroke-[#60A5FA]" strokeWidth="2" />
          <circle cx="282" cy="77" r="3.5" className={fillAccent} />
          <text x="282" y="148" textAnchor="middle" className={textMuted}>Конечный скачок</text>
        </svg>
      );
  }
}
