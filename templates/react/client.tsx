import { createRoot } from "react-dom/client";
import { useGameView, submitAction } from "@pomiapp/game-sdk/react";
import "./table.css";
function Board() {
  const game = useGameView<{ left: number; turn: number }>();
  if (!game) return null;
  const { left, turn } = game.view;
  return (
    <main>
      <h1>月石拾取</h1>
      {game.phase !== "lobby" && (
        <p>
          {!left
            ? "本局结束"
            : game.seat === turn
              ? "轮到你取石"
              : "等待对手取石"}
        </p>
      )}
      <section aria-label="剩余月石">
        {Array.from({ length: left }, (_, i) => (
          <i key={i} />
        ))}
      </section>
      {game.phase !== "lobby" && (
        <footer>
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              disabled={left < n || game.seat !== turn}
              onClick={() => submitAction(n)}
            >
              取 {n} 颗
            </button>
          ))}
        </footer>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Board />);
