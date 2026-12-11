import { connectRealtimeGame } from "@pomiapp/game-sdk/realtime";
import { bend, colors, finish, itemNames, lap, type RaceView } from "./race";
import "./table.css";
document.body.innerHTML =
  '<main><canvas></canvas><header><div><small>COAST CIRCUIT</small><strong>落日环岛</strong></div><aside></aside></header><output></output><footer><div class="controls"><button data-key="left">◀</button><button data-key="right">▶</button></div><div class="controls"><button data-key="item">道具</button><button data-key="brake">刹车</button><button data-key="gas">油门</button></div></footer></main>';
const canvas = document.querySelector("canvas")!,
  ctx = canvas.getContext("2d")!;
const hud = document.querySelector("aside")!,
  status = document.querySelector("output")!,
  itemButton = document.querySelector<HTMLButtonElement>('[data-key="item"]')!;
const W = 960,
  H = 510,
  horizon = 168;
canvas.width = W;
canvas.height = H;
function poly(points: number[], color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0]!, points[1]!);
  for (let i = 2; i < points.length; i += 2)
    ctx.lineTo(points[i]!, points[i + 1]!);
  ctx.closePath();
  ctx.fill();
}
function road(d: number, x: number, y: number) {
  const k = Math.max(0.012, (y - horizon) / (H - horizon)),
    z = 9 / k - 9;
  return {
    mid: W * 0.5 - x * k * 310 + (bend(d + z) - bend(d)) * 200 * (1 - k),
    half: W * 0.51 * k,
    z,
  };
}
function car(
  cx: number,
  cy: number,
  scale: number,
  color: string,
  shield: boolean,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#31284077";
  ctx.beginPath();
  ctx.ellipse(0, 5, 43, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const x of [-36, 23]) {
    ctx.fillStyle = "#252934";
    ctx.fillRect(x, -13, 13, 17);
  }
  poly(
    [-39, -5, -36, -20, -21, -24, -14, -36, 14, -36, 23, -24, 36, -20, 39, -5],
    color,
  );
  poly([-19, -23, -10, -33, 10, -33, 17, -23], "#273b55");
  ctx.fillStyle = "#202431";
  ctx.fillRect(-30, -22, 60, 4);
  ctx.fillRect(-24, -5, 48, 4);
  ctx.fillStyle = "#ffe4ca";
  ctx.fillRect(-32, -14, 12, 4);
  ctx.fillRect(20, -14, 12, 4);
  if (shield) {
    ctx.strokeStyle = "#7effdf";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -16, 51, 31, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
function paint(
  v: RaceView,
  seat: number | null,
  names: readonly string[],
  prev: RaceView | undefined,
  t: number,
  phase: string,
) {
  const camera = seat ?? v.order?.[0] ?? 0;
  const cars = (v.cars ?? []).map((c, i) => {
    const old = prev?.cars?.[i];
    return old
      ? {
          ...c,
          distance: old.distance + (c.distance - old.distance) * t,
          x: old.x + (c.x - old.x) * t,
        }
      : c;
  });
  const own = cars[camera],
    d = own?.distance ?? 0,
    x = own?.x ?? 0;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 30);
  sky.addColorStop(0, "#405189");
  sky.addColorStop(0.65, "#d695a2");
  sky.addColorStop(1, "#ffca97");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffe29e";
  ctx.beginPath();
  ctx.arc(714, 105, 39, 0, 7);
  ctx.fill();
  for (let n = 0; n < 2; n++) {
    const pts = [0, 180];
    for (let k = 0; k <= W; k += 12)
      pts.push(
        k,
        142 +
          n * 16 -
          Math.sin(k * 0.006 + n + d * 0.0009) * 16 -
          Math.cos(k * 0.018 + n) * 9,
      );
    pts.push(W, 185);
    poly(pts, n ? "#706984" : "#82718e");
  }
  ctx.fillStyle = "#80b3b1";
  ctx.fillRect(0, horizon, W, 33);
  for (let y = horizon + 1; y < H; y += 3) {
    const a = road(d, x, y),
      b = road(d, x, y + 3),
      alt = Math.floor((d + a.z) / 6) % 2;
    ctx.fillStyle = alt ? "#99a775" : "#a4ae7b";
    ctx.fillRect(0, y, W, 3);
    const strip = (l: number, r: number, color: string) =>
      poly(
        [
          a.mid + l * a.half,
          y,
          a.mid + r * a.half,
          y,
          b.mid + r * b.half,
          y + 3,
          b.mid + l * b.half,
          y + 3,
        ],
        color,
      );
    strip(-1.05, 1.05, alt ? "#e88d7d" : "#f5deb2");
    strip(-1, 1, alt ? "#495061" : "#4b5262");
    if (alt) {
      strip(-0.337, -0.326, "#f7e3bd");
      strip(0.326, 0.337, "#f7e3bd");
    }
    if (Math.floor((d + a.z) % 100) < 2) {
      for (let k = 0; k < 6; k++)
        strip(-1 + k / 3, -1 + (k + 1) / 3, k % 2 ? "#f6cd72" : "#fff3bd");
    }
  }
  cars
    .map((c, i) => ({ c, i, z: c.distance - d }))
    .filter((o) => o.i !== camera && o.z >= -1 && o.z < 200)
    .sort((a, b) => b.z - a.z)
    .forEach(({ c, i, z }) => {
      const k = 9 / (Math.max(0, z) + 9),
        y = horizon + k * (H - horizon - 45),
        a = road(d, x, y);
      car(a.mid + c.x * a.half, y, k * 1.25, colors[i]!, c.shield > v.tick);
    });
  car(
    W / 2 + x * 95,
    H - 50,
    1.65,
    colors[camera]!,
    !!own && own.shield > v.tick,
  );
  hud.textContent = own
    ? `第 ${v.order.indexOf(camera) + 1} / ${cars.length} 名 圈 ${Math.min(3, 1 + Math.floor(d / lap))}/3 ${Math.round(own.speed * 3.6)} km/h`
    : "三圈道具赛";
  status.textContent =
    phase === "lobby"
      ? "等待发车"
      : phase === "finished"
        ? "冠军 " + (names[v.order[0]!] ?? "车手")
        : v.tick < 60
          ? String(Math.ceil((60 - v.tick) / 20))
          : own?.distance === finish
            ? "已冲线"
            : seat === null
              ? "观战 " + (names[camera] ?? "")
              : "";
  itemButton.textContent = v.item ? itemNames[v.item] : "道具";
  itemButton.disabled = !v.item || phase !== "playing";
  document.querySelector("footer")!.hidden =
    seat === null || phase !== "playing";
}
const client = connectRealtimeGame<RaceView>((f, p, t) => {
  if (f.view) paint(f.view, f.seat, f.players, p?.view, t, f.phase);
});
const held = new Set<string>();
function update() {
  client.control({
    gas: held.has("gas"),
    brake: held.has("brake"),
    steer: Number(held.has("right")) - Number(held.has("left")),
  });
}
const keys: Record<string, string> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "gas",
  KeyW: "gas",
  ArrowDown: "brake",
  KeyS: "brake",
  Space: "item",
};
window.addEventListener("keydown", (e) => {
  const k = keys[e.code];
  if (!k) return;
  e.preventDefault();
  if (e.repeat) return;
  if (k === "item") client.command("use");
  else {
    held.add(k);
    update();
  }
});
window.addEventListener("keyup", (e) => {
  if (keys[e.code]) {
    held.delete(keys[e.code]!);
    update();
  }
});
window.addEventListener("blur", () => {
  held.clear();
  update();
});
for (const button of document.querySelectorAll<HTMLButtonElement>(
  "[data-key]",
)) {
  const k = button.dataset.key!;
  button.onpointerdown = (e) => {
    button.setPointerCapture(e.pointerId);
    if (k === "item") client.command("use");
    else {
      held.add(k);
      update();
    }
  };
  button.onlostpointercapture = () => {
    held.delete(k);
    update();
  };
}
