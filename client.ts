import { connectGame } from "@pomiapp/game-sdk";
import type { View } from "./server";
import "./table.css";
const feedback = document.createElement("p");
const game = connectGame<View, number>((view, seat, table) => {
  const heading = document.createElement("h2");
  heading.textContent =
    view.phase === "finished"
      ? "竞标结束"
      : "第 " +
        view.round +
        " 轮 · " +
        (view.phase === "bid" ? "秘密报价" : "报价揭晓");
  const scores = document.createElement("p");
  scores.textContent = view.scores
    .map(
      (score, i) => (table.players[i] || i + 1 + " 号位") + " " + score + " 分",
    )
    .join(" ｜ ");
  feedback.textContent = "";
  document.body.replaceChildren(heading, scores);
  if (view.phase === "bid") {
    const count = document.createElement("p");
    count.textContent =
      "已报价 " +
      view.submitted.filter(Boolean).length +
      " / " +
      view.submitted.length;
    document.body.append(count);
    for (const bid of view.hand) {
      const button = document.createElement("button");
      button.textContent = String(bid);
      button.disabled = seat === null || !!view.submitted[seat];
      button.onclick = async () => {
        for (const item of document.querySelectorAll("button"))
          item.disabled = true;
        const receipt = await game.submit(bid);
        if (receipt !== "accepted" && button.isConnected) {
          feedback.textContent =
            receipt === "unconfirmed"
              ? "尚未确认，请核对牌桌后重试"
              : "未提交，请重新选择";
          for (const item of document.querySelectorAll("button"))
            item.disabled = false;
        }
      };
      document.body.append(button);
    }
  } else {
    const result = document.createElement("p");
    result.textContent = "本轮报价　" + view.revealed.join(" ｜ ");
    document.body.append(result);
  }
  document.body.append(feedback);
});
