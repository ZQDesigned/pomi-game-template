import "./table.css";
import { connectGame } from "@pomiapp/game-sdk";
const game = connectGame<{ left: number; turn: number }, number>(
  (board, seat) => {
    const title = document.createElement("h2");
    title.textContent = board.left
      ? `桌上还有 ${board.left} 颗石子`
      : "石子已取完";
    document.body.replaceChildren(title);
    for (let count = 1; count <= Math.min(3, board.left); count++) {
      const button = document.createElement("button");
      button.textContent = "取 " + count + " 颗";
      button.disabled = board.turn !== seat;
      button.onclick = () => game.act(count);
      document.body.append(button);
    }
  },
);
