import { defineGame } from "@pomiapp/game-sdk";
type Board = { left: number; turn: number; winner?: number };
export default defineGame<Board, number, Board>(({ state, event, players }) => {
  let board = state ?? { left: 15, turn: 0 };
  if (event.type === "action") {
    const count = event.action;
    if (
      event.seat !== board.turn ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > Math.min(3, board.left)
    )
      throw Error("非法取子");
    board = {
      left: board.left - count,
      turn: (event.seat + 1) % players,
      ...(board.left === count ? { winner: event.seat } : {}),
    };
  }
  return {
    state: board,
    publicView: board,
    ...(board.left === 0 ? { winners: [board.winner!] } : {}),
  };
});
