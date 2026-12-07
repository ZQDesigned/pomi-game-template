import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createTableTest } from "@pomiapp/game-sdk/testing";
import { loadRules } from "./rules.mjs";

const { bundle, reduce } = await loadRules();
const shell = await readFile(new URL("./index.html", import.meta.url));
const players = Number(
  process.env.PLAYERS ??
    Math.max(
      bundle.manifest.minPlayers,
      Math.min(3, bundle.manifest.maxPlayers),
    ),
);
if (
  !Number.isInteger(players) ||
  players < bundle.manifest.minPlayers ||
  players > bundle.manifest.maxPlayers
) {
  throw Error("PLAYERS 超出 game.json 声明的人数范围");
}
const port = Number(process.env.PORT ?? 4173);
const address = "127.0.0.1:" + port;
let table,
  revision = 0,
  windowStart;
const seatSteps = new Map();
function reset() {
  const matchId = randomUUID();
  table = createTableTest(reduce, {
    matchId,
    players,
    now: Date.now(),
    seed: randomUUID(),
  });
  windowStart = ++revision;
  seatSteps.clear();
}
function advance(previousWindow, seat) {
  revision++;
  const nextWindow = table.frame().responseWindow;
  if (nextWindow !== previousWindow) {
    seatSteps.clear();
    windowStart = revision;
  } else if (nextWindow && seat !== undefined) seatSteps.set(seat, revision);
}
function tick() {
  const frame = table.frame(),
    now = Date.now();
  table.tick(now);
  if (!frame.winners && frame.deadline !== undefined && now >= frame.deadline)
    advance(frame.responseWindow);
}
function snapshot() {
  const frame = table.frame();
  return {
    title: bundle.manifest.name,
    players,
    revision,
    publicView: frame.publicView,
    seats: frame.seats,
    winners: frame.winners,
    deadline: frame.deadline,
    serverTime: Date.now(),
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
    if (req.url === "/rules")
      return send(
        200,
        "application/json",
        JSON.stringify(bundle.manifest.rules),
      );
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
      tick();
      const frame = table.frame();
      const earliest = frame.responseWindow
        ? Math.max(windowStart, seatSteps.get(action.seat) ?? 0)
        : revision;
      if (
        frame.winners ||
        !Number.isInteger(action.revision) ||
        action.revision < earliest ||
        action.revision > revision
      )
        throw Error("此操作已失效");
      table.act(action.seat, action.action);
      advance(frame.responseWindow, action.seat);
    }
    send(200, "application/json", JSON.stringify(snapshot()));
  } catch (err) {
    send(409, "text/plain", err.message);
  }
});
const clock = setInterval(() => {
  try {
    tick();
  } catch (error) {
    console.error("规则超时处理失败", error.message);
  }
}, 500);
server.on("close", () => clearInterval(clock));
server.listen(port, "127.0.0.1", () =>
  console.log("本地对局预览 http://" + address),
);
