import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { loadRules } from "./rules.mjs";

const { bundle, reduce } = await loadRules();
const shell = await readFile(new URL("./index.html", import.meta.url));
const players = Number(process.env.PLAYERS ?? bundle.manifest.minPlayers);
if (
  !Number.isInteger(players) ||
  players < bundle.manifest.minPlayers ||
  players > bundle.manifest.maxPlayers
) {
  throw Error("PLAYERS 超出 game.json 声明的人数范围");
}
const port = Number(process.env.PORT ?? 4173);
const address = "127.0.0.1:" + port;
let matchId,
  frame,
  revision = 0;
function reset() {
  matchId = randomUUID();
  frame = reduce({
    matchId,
    revision: 0,
    players,
    event: { type: "start" },
    state: null,
  });
  revision++;
}
function snapshot() {
  return {
    title: bundle.manifest.name,
    players,
    revision,
    publicView: frame.publicView,
    seats: frame.seats,
    winners: frame.winners,
  };
}
reset();
const server = createServer(async (req, res) => {
  function send(status, type, body) {
    res.writeHead(status, {
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(body);
  }
  if (req.headers.host !== address) return send(403, "text/plain", "仅限本机");
  if (req.method === "GET") {
    if (req.url === "/") return send(200, "text/html", shell);
    if (req.url === "/state")
      return send(200, "application/json", JSON.stringify(snapshot()));
    if (req.url === "/client") {
      res.setHeader(
        "Content-Security-Policy",
        "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; base-uri 'none'; form-action 'none'",
      );
      return send(
        200,
        "text/html",
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><script>' +
          bundle.client.replace(/<\/script/gi, "<\\/script") +
          "</script>",
      );
    }
  }
  if (req.method !== "POST" || !["/action", "/reset"].includes(req.url))
    return send(404, "text/plain", "");
  if (req.headers.origin !== "http://" + address)
    return send(403, "text/plain", "来源无效");
  try {
    if (req.url === "/reset") reset();
    else {
      let body = "";
      for await (const chunk of req) {
        body += chunk.toString();
        if (Buffer.byteLength(body) > 16384)
          return send(413, "text/plain", "操作过大");
      }
      const action = JSON.parse(body);
      if (
        frame.winners ||
        action.revision !== revision ||
        !Number.isInteger(action.seat) ||
        action.seat < 0 ||
        action.seat >= players
      )
        throw Error("此操作已失效");
      frame = reduce({
        matchId,
        revision,
        players,
        state: structuredClone(frame.state),
        event: { type: "action", seat: action.seat, action: action.action },
      });
      revision++;
    }
    send(200, "application/json", JSON.stringify(snapshot()));
  } catch (err) {
    send(409, "text/plain", err.message);
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log("本地对局预览 http://" + address),
);
