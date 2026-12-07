import { defineTable, type TableContext } from "@pomiapp/game-sdk/table";
type State = {
  round: number;
  phase: "bid" | "reveal" | "finished";
  hands: number[][];
  bids: (number | null)[];
  scores: number[];
  deadline: number;
};
export type View = {
  round: number;
  phase: State["phase"];
  hand: number[];
  submitted: boolean[];
  scores: number[];
  revealed: (number | null)[];
};
function reveal(state: State, now: number) {
  const bids = state.hands.map((hand, i) => state.bids[i] ?? Math.min(...hand));
  const unique = bids.filter(
    (value) => bids.indexOf(value) === bids.lastIndexOf(value),
  );
  const winner = bids.indexOf(Math.max(...unique));
  if (winner >= 0) state.scores[winner]! += state.round;
  state.bids = bids;
  state.hands = state.hands.map((hand, i) =>
    hand.filter((value) => value !== bids[i]),
  );
  state.phase = "reveal";
  state.deadline = now + 3000;
  return state;
}
export default defineTable<State, number, View>({
  setup({ players, now, random }: TableContext) {
    return {
      round: 1,
      phase: "bid",
      hands: Array.from({ length: players }, () =>
        random.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4),
      ),
      bids: Array(players).fill(null),
      scores: Array(players).fill(0),
      deadline: now + 35000,
    };
  },
  move(state, seat, bid, { now }) {
    if (!state.hands[seat]?.includes(bid)) throw Error("无此报价牌");
    state.bids[seat] = bid;
    return state.bids.includes(null) ? state : reveal(state, now);
  },
  timeout(state, { now }) {
    if (state.phase === "bid") return reveal(state, now);
    if (state.round === 3) state.phase = "finished";
    else {
      state.round++;
      state.phase = "bid";
      state.bids.fill(null);
      state.deadline = now + 35000;
    }
    return state;
  },
  status(state) {
    if (state.phase === "finished") {
      const highest = Math.max(...state.scores);
      const winners = state.scores.flatMap((score, i) =>
        score === highest ? [i] : [],
      );
      return { winners: winners.length === state.scores.length ? [] : winners };
    }
    return {
      deadline: state.deadline,
      responseWindow: state.phase === "bid" ? "bid-" + state.round : undefined,
      actors: state.bids.flatMap((bid, i) =>
        state.phase === "bid" && bid === null ? [i] : [],
      ),
    };
  },
  view(state, seat) {
    return {
      round: state.round,
      phase: state.phase,
      hand: seat === null ? [] : state.hands[seat]!,
      submitted: state.bids.map((bid) => bid !== null),
      scores: state.scores,
      revealed: state.phase === "bid" ? [] : state.bids,
    };
  },
});
