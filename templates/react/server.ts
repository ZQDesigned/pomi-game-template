import { defineTable } from "@pomiapp/game-sdk/table";
type Board = { left: number; turn: number; winner?: number };
export default defineTable<Board, number, Board>({
  setup: () => ({ left: 15, turn: 0 }),
  move(board, seat, count, ctx) {
    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > Math.min(3, board.left)
    )
      throw Error("非法取子");
    return {
      left: board.left - count,
      turn: (seat + 1) % ctx.players,
      ...(count === board.left ? { winner: seat } : {}),
    };
  },
  status: (board) =>
    board.winner === undefined
      ? { actors: [board.turn] }
      : { winners: [board.winner] },
  view: (board) => board,
});
