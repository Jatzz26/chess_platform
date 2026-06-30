import { Chess, Color, PieceSymbol, Square } from 'chess.js';
import { MouseEvent, memo, useEffect, useState } from 'react';
import { MOVE } from '../screens/Game';
import LetterNotation from './chess-board/LetterNotation';
import LegalMoveIndicator from './chess-board/LegalMoveIndicator';
import ChessSquare from './chess-board/ChessSquare';
import NumberNotation from './chess-board/NumberNotation';
import PromotionModal from './chess-board/PromotionModal';
import { drawArrow } from '../utils/canvas';
import Confetti from 'react-confetti';
import MoveSound from '/move.wav';
import CaptureSound from '/capture.wav';

import { useRecoilState } from 'recoil';
import { isBoardFlippedAtom, movesAtom, userSelectedMoveIndexAtom } from '@repo/store/chessBoard';

/**
 * Returns true if the piece on `from` is a pawn about to reach the
 * back rank (rank 1 for black, rank 8 for white).  This is the
 * correct check – the old version compared against move history
 * which caused it to always return false on first promotion.
 */
export function isPromoting(chess: Chess, from: Square, to: Square) {
  if (!from) return false;

  const piece = chess.get(from);
  if (!piece || piece.type !== 'p') return false;
  if (piece.color !== chess.turn()) return false;

  // White promotes on rank 8, black on rank 1
  const promotionRank = piece.color === 'w' ? '8' : '1';
  return to.endsWith(promotionRank);
}

export const ChessBoard = memo(
  ({
    gameId,
    started,
    myColor,
    chess,
    board,
    socket,
    setBoard,
  }: {
    myColor: Color;
    gameId: string;
    started: boolean;
    chess: Chess;
    setBoard: React.Dispatch<
      React.SetStateAction<
        ({
          square: Square;
          type: PieceSymbol;
          color: Color;
        } | null)[][]
      >
    >;
    board: ({
      square: Square;
      type: PieceSymbol;
      color: Color;
    } | null)[][];
    socket: WebSocket;
  }) => {
    const [isFlipped, setIsFlipped] = useRecoilState(isBoardFlippedAtom);
    const [userSelectedMoveIndex, setUserSelectedMoveIndex] = useRecoilState(userSelectedMoveIndexAtom);
    const [moves, setMoves] = useRecoilState(movesAtom);
    const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
    const [rightClickedSquares, setRightClickedSquares] = useState<string[]>([]);
    const [arrowStart, setArrowStart] = useState<string | null>(null);

    const [from, setFrom] = useState<null | Square>(null);
    const isMyTurn = myColor === chess.turn();
    const [legalMoves, setLegalMoves] = useState<string[]>([]);

    const labels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
    const boxSize = 80;
    const [gameOver, setGameOver] = useState(false);
    const moveAudio = new Audio(MoveSound);
    const captureAudio = new Audio(CaptureSound);

    // --- Promotion state ---
    // When the pawn reaches the back rank we pause and show the picker
    const [promotionPending, setPromotionPending] = useState<{
      from: Square;
      to: Square;
      fileIndex: number; // 0-7 column of the destination square
    } | null>(null);

    const handleMouseDown = (e: MouseEvent<HTMLDivElement>, squareRep: string) => {
      e.preventDefault();
      if (e.button === 2) {
        setArrowStart(squareRep);
      }
    };

    useEffect(() => {
      if (myColor === 'b') {
        setIsFlipped(true);
      }
    }, [myColor]);

    const clearCanvas = () => {
      setRightClickedSquares([]);
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    const handleRightClick = (squareRep: string) => {
      if (rightClickedSquares.includes(squareRep)) {
        setRightClickedSquares((prev) => prev.filter((sq) => sq !== squareRep));
      } else {
        setRightClickedSquares((prev) => [...prev, squareRep]);
      }
    };

    const handleDrawArrow = (squareRep: string) => {
      if (arrowStart) {
        const stoppedAtSquare = squareRep;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawArrow({
              ctx,
              start: arrowStart,
              end: stoppedAtSquare,
              isFlipped,
              squareSize: boxSize,
            });
          }
        }
        setArrowStart(null);
      }
    };

    const handleMouseUp = (e: MouseEvent<HTMLDivElement>, squareRep: string) => {
      e.preventDefault();
      if (!started) {
        return;
      }
      if (e.button === 2) {
        if (arrowStart === squareRep) {
          handleRightClick(squareRep);
        } else {
          handleDrawArrow(squareRep);
        }
      } else {
        clearCanvas();
      }
    };

    useEffect(() => {
      clearCanvas();
      const lMove = moves.at(-1);
      if (lMove) {
        setLastMove({
          from: lMove.from,
          to: lMove.to,
        });
      } else {
        setLastMove(null);
      }
    }, [moves]);

    useEffect(() => {
      if (userSelectedMoveIndex !== null) {
        const move = moves[userSelectedMoveIndex];
        setLastMove({
          from: move.from,
          to: move.to,
        });
        chess.load(move.after);
        setBoard(chess.board());
        return;
      }
    }, [userSelectedMoveIndex]);

    useEffect(() => {
      if (userSelectedMoveIndex !== null) {
        chess.reset();
        moves.forEach((move) => {
          chess.move({ from: move.from, to: move.to, promotion: move.promotion ?? 'q' });
        });
        setBoard(chess.board());
        setUserSelectedMoveIndex(null);
      } else {
        setBoard(chess.board());
      }
    }, [moves]);

    /** Called after the player picks a promotion piece */
    const handlePromotionSelect = (piece: PieceSymbol) => {
      if (!promotionPending) return;
      const { from: pFrom, to: pTo } = promotionPending;
      setPromotionPending(null);

      try {
        const moveResult = chess.move({ from: pFrom, to: pTo, promotion: piece });
        if (moveResult) {
          moveAudio.play();
          if (moveResult.captured) captureAudio.play();
          setMoves((prev) => [...prev, moveResult]);
          setFrom(null);
          setLegalMoves([]);
          if (moveResult.san.includes('#')) setGameOver(true);
          socket.send(
            JSON.stringify({
              type: MOVE,
              payload: { gameId, move: moveResult },
            })
          );
        }
      } catch (e) {
        console.error('Promotion move failed:', e);
      }
    };

    /** Cancel promotion – put the pawn back */
    const handlePromotionCancel = () => {
      setPromotionPending(null);
      setFrom(null);
      setLegalMoves([]);
    };

    return (
      <>
        {gameOver && <Confetti />}
        <div className="flex relative">
          <div className="text-white-200 rounded-md overflow-hidden">
            {(isFlipped ? board.slice().reverse() : board).map((row, i) => {
              i = isFlipped ? i + 1 : 8 - i;
              return (
                <div key={i} className="flex relative">
                  <NumberNotation isMainBoxColor={isFlipped ? i % 2 !== 0 : i % 2 === 0} label={i.toString()} />
                  {(isFlipped ? row.slice().reverse() : row).map((square, j) => {
                    j = isFlipped ? 7 - (j % 8) : j % 8;

                    const isMainBoxColor = (i + j) % 2 !== 0;
                    const squareRepresentation = (String.fromCharCode(97 + j) + '' + i) as Square;
                    const isHighlightedSquare =
                      from === squareRepresentation ||
                      squareRepresentation === lastMove?.from ||
                      squareRepresentation === lastMove?.to;
                    const isRightClickedSquare = rightClickedSquares.includes(squareRepresentation);

                    const piece = square && square.type;
                    const isKingInCheckSquare = piece === 'k' && square?.color === chess.turn() && chess.inCheck();

                    return (
                      <div
                        onClick={() => {
                          if (!started) return;

                          // If promotion modal is open, ignore board clicks (handled by modal)
                          if (promotionPending) return;

                          if (userSelectedMoveIndex !== null) {
                            chess.reset();
                            moves.forEach((move) => {
                              chess.move({ from: move.from, to: move.to });
                            });
                            setBoard(chess.board());
                            setUserSelectedMoveIndex(null);
                            return;
                          }
                          if (!isMyTurn) return;

                          // 1. Click same square → deselect
                          if (from === squareRepresentation) {
                            setFrom(null);
                            setLegalMoves([]);
                            return;
                          }

                          // 2. Click own piece → change selection
                          if (square && square.color === chess.turn()) {
                            setFrom(squareRepresentation);
                            setLegalMoves(
                              chess
                                .moves({ verbose: true, square: squareRepresentation })
                                .map((move) => move.to)
                            );
                            return;
                          }

                          // 3. Make move if from is selected
                          if (from) {
                            // Check for promotion BEFORE calling chess.move()
                            if (isPromoting(chess, from, squareRepresentation)) {
                              // Calculate file index for positioning the modal
                              const fileIndex = squareRepresentation.charCodeAt(0) - 97; // 'a'=0 … 'h'=7
                              setPromotionPending({
                                from,
                                to: squareRepresentation,
                                fileIndex: isFlipped ? 7 - fileIndex : fileIndex,
                              });
                              return; // wait for picker
                            }

                            try {
                              const moveResult = chess.move({ from, to: squareRepresentation });
                              if (moveResult) {
                                moveAudio.play();
                                if (moveResult.captured) captureAudio.play();
                                setMoves((prev) => [...prev, moveResult]);
                                setFrom(null);
                                setLegalMoves([]);
                                if (moveResult.san.includes('#')) setGameOver(true);
                                socket.send(
                                  JSON.stringify({
                                    type: MOVE,
                                    payload: { gameId, move: moveResult },
                                  })
                                );
                              }
                            } catch (e) {
                              console.log('Move error:', e);
                            }
                          }
                        }}
                        style={{ width: boxSize, height: boxSize }}
                        key={j}
                        className={`${
                          isRightClickedSquare
                            ? isMainBoxColor
                              ? 'bg-[#CF664E]'
                              : 'bg-[#E87764]'
                            : isKingInCheckSquare
                            ? 'bg-[#FF6347]'
                            : isHighlightedSquare
                            ? `${isMainBoxColor ? 'bg-[#BBCB45]' : 'bg-[#F4F687]'}`
                            : isMainBoxColor
                            ? 'bg-boardDark'
                            : 'bg-boardLight'
                        }`}
                        onContextMenu={(e) => {
                          e.preventDefault();
                        }}
                        onMouseDown={(e) => {
                          handleMouseDown(e, squareRepresentation);
                        }}
                        onMouseUp={(e) => {
                          handleMouseUp(e, squareRepresentation);
                        }}
                      >
                        <div className="w-full justify-center flex h-full relative">
                          {square && <ChessSquare square={square} />}
                          {isFlipped
                            ? i === 8 && <LetterNotation label={labels[j]} isMainBoxColor={j % 2 === 0} />
                            : i === 1 && <LetterNotation label={labels[j]} isMainBoxColor={j % 2 !== 0} />}
                          {!!from && legalMoves.includes(squareRepresentation) && (
                            <LegalMoveIndicator isMainBoxColor={isMainBoxColor} isPiece={!!square?.type} />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Promotion picker – rendered absolutely over the board */}
          {promotionPending && (
            <PromotionModal
              color={myColor}
              onSelect={handlePromotionSelect}
              onCancel={handlePromotionCancel}
              fileIndex={promotionPending.fileIndex}
              isFlipped={isFlipped}
              boxSize={boxSize}
            />
          )}

          <canvas
            ref={(ref) => setCanvas(ref)}
            width={boxSize * 8}
            height={boxSize * 8}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              pointerEvents: 'none',
            }}
            onContextMenu={(e) => e.preventDefault()}
            onMouseDown={(e) => {
              e.preventDefault();
            }}
            onMouseUp={(e) => e.preventDefault()}
          ></canvas>
        </div>
      </>
    );
  }
);
