import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useGameView, submitAction } from "@pomiapp/game-sdk/react";
import { createReef } from "./scene";
import "./table.css";

type ReefView = { left: number; turn: number; winner?: number };
function Game() {
  const game = useGameView<ReefView>();
  if (!game) return null;
  if (game.phase === "lobby" && game.players.length === 0) {
    return (
      <main className="start-page">
        <div className="start-crystal" aria-hidden="true" />
        <h1>星礁采晶</h1>
        <p>轮流采集晶体，采得最后一颗的玩家获胜。</p>
      </main>
    );
  }
  return <Board game={game} />;
}
function Board({
  game,
}: {
  game: NonNullable<ReturnType<typeof useGameView<ReefView>>>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const update = useRef<((left: number) => void) | undefined>(undefined);
  const [count, setCount] = useState(1),
    [flat, setFlat] = useState(false),
    [pending, setPending] = useState(false),
    [receipt, setReceipt] = useState("");
  const left = game?.view.left ?? 15,
    turn = game?.view.turn,
    seat = game?.seat,
    mine = left > 0 && seat != null && turn === seat;
  const amount = Math.min(count, left);
  const latest = useRef({ left, mine });
  latest.current = { left, mine };
  const [generation, restore] = useState(0);
  useEffect(() => {
    const c = canvas.current!;
    const controller = new AbortController();
    const lost = (e: Event) => {
      e.preventDefault();
      setFlat(true);
    };
    const recovered = () => restore((n) => n + 1);
    c.addEventListener("webglcontextlost", lost);
    c.addEventListener("webglcontextrestored", recovered);
    createReef(
      c,
      () => {
        if (latest.current.mine)
          setCount((n) => (n % Math.min(3, latest.current.left)) + 1);
      },
      controller.signal,
    )
      .then((fn) => {
        if (fn && !controller.signal.aborted) {
          update.current = fn;
          fn(latest.current.left);
          setFlat(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFlat(true);
      });
    return () => {
      controller.abort();
      update.current = undefined;
      c.removeEventListener("webglcontextlost", lost);
      c.removeEventListener("webglcontextrestored", recovered);
    };
  }, [generation]);
  useEffect(() => {
    update.current?.(left);
    setCount(1);
    setReceipt("");
  }, [left]);
  async function take() {
    if (!mine || pending) return;
    setPending(true);
    try {
      const result = await submitAction(amount);
      if (result !== "accepted")
        setReceipt(
          result === "unconfirmed" ? "等待对局同步" : "请按当前回合重试",
        );
    } finally {
      setPending(false);
    }
  }
  const turnText = !game
    ? "正在连接"
    : !left
      ? game.seat === null
        ? "对局结束"
        : game.seat === game.view.winner
          ? "你赢了"
          : "对手获胜"
      : mine
        ? "轮到你采集"
        : seat === null
          ? "观战中"
          : "对手采集中";
  return (
    <main className={game?.phase === "lobby" ? "lobby" : undefined}>
      {game?.phase !== "lobby" && (
        <header>
          <div>
            <small>STAR REEF</small>
            <h1>星礁采晶</h1>
          </div>
          <span>{turnText}</span>
        </header>
      )}
      <section>
        <canvas
          ref={canvas}
          style={{ visibility: flat ? "hidden" : "visible" }}
        />
        {flat && (
          <div className="flat">
            {Array.from({ length: left }, (_, i) => (
              <b key={i}>◆</b>
            ))}
          </div>
        )}
        <aside>
          <strong>{left}</strong> 剩余晶体
        </aside>
      </section>
      {game?.phase !== "lobby" && (
        <footer>
          <div className="picks">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                aria-pressed={amount === n}
                disabled={!mine || n > left || pending}
                onClick={() => setCount(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <button className="take" onClick={take} disabled={!mine || pending}>
            {receipt || (mine ? "采集 " + amount + " 颗" : turnText)}
          </button>
        </footer>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Game />);
