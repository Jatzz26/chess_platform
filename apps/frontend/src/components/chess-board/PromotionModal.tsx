import { Color, PieceSymbol } from 'chess.js';

interface PromotionModalProps {
  color: Color;
  onSelect: (piece: PieceSymbol) => void;
  onCancel: () => void;
  /** The column index (0-7) of the promotion square so the picker aligns with that file */
  fileIndex: number;
  /** Whether the board is flipped (black perspective) */
  isFlipped: boolean;
  /** Size of each square in px */
  boxSize: number;
}

const PROMOTION_PIECES: { symbol: PieceSymbol; label: string }[] = [
  { symbol: 'q', label: 'Queen' },
  { symbol: 'r', label: 'Rook' },
  { symbol: 'b', label: 'Bishop' },
  { symbol: 'n', label: 'Knight' },
];

const PromotionModal = ({
  color,
  onSelect,
  onCancel,
  fileIndex,
  isFlipped,
  boxSize,
}: PromotionModalProps) => {
  // White's pawn reaches rank 8 (top of normal board / bottom of flipped)
  // Black's pawn reaches rank 1 (bottom of normal board / top of flipped)
  const isTop = color === 'w' ? !isFlipped : isFlipped;

  // leftPx accounts for the NumberNotation gutter (20px wide)
  const leftPx = fileIndex * boxSize + 20;

  return (
    <>
      {/* Dark overlay – clicking it cancels promotion */}
      <div
        className="absolute inset-0 z-30 bg-black/60 backdrop-blur-[2px] cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onCancel();
        }}
      />

      {/* Piece picker strip – 4 squares stacked at the correct file */}
      <div
        className="absolute z-40 flex flex-col rounded-xl overflow-hidden shadow-[0_8px_40px_rgba(0,0,0,0.8)] border border-white/20"
        style={{
          left: leftPx,
          top: isTop ? 0 : 'auto',
          bottom: isTop ? 'auto' : 0,
          width: boxSize,
        }}
        // Prevent overlay's onClick from bubbling up through this element
        onClick={(e) => e.stopPropagation()}
      >
        {PROMOTION_PIECES.map(({ symbol, label }) => (
          <button
            key={symbol}
            title={label}
            onMouseDown={(e) => {
              // Use onMouseDown so it fires before the overlay's onClick
              e.stopPropagation();
              e.preventDefault();
              onSelect(symbol);
            }}
            className="group relative flex items-center justify-center transition-all duration-150 cursor-pointer"
            style={{
              width: boxSize,
              height: boxSize,
              background: color === 'w' ? '#f0d9b5' : '#b58863',
            }}
          >
            {/* Hover highlight */}
            <div className="absolute inset-0 bg-emerald-400/0 group-hover:bg-emerald-400/30 transition-colors duration-150" />
            <img
              src={`/${color === 'b' ? `b${symbol}` : `w${symbol}`}.png`}
              alt={label}
              draggable={false}
              className="w-[4.25rem] relative z-10 drop-shadow-xl group-hover:scale-110 transition-transform duration-150"
            />
            {/* Label badge */}
            <span className="absolute -right-[76px] top-1/2 -translate-y-1/2 bg-gray-900/95 text-white text-xs font-semibold px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap border border-white/10 shadow-xl">
              {label}
            </span>
          </button>
        ))}
      </div>
    </>
  );
};

export default PromotionModal;
