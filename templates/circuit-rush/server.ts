import { defineRealtimeGame } from "@pomiapp/game-sdk/realtime";
import { finish, bend, type Car, type RaceView, type Item } from "./race";
interface State {
  tick: number;
  cars: Car[];
  items: (Item | null)[];
  order: number[];
  end: number;
}
const items: Item[] = ["turbo", "shield", "pulse"];
export default defineRealtimeGame<State, RaceView>({
  setup({ players }) {
    return {
      tick: 0,
      cars: Array.from({ length: players }, (_, i) => ({
        x: ((i % 5) - 2) * 0.3,
        distance: 0,
        speed: 0,
        boost: 0,
        shield: 0,
        slow: 0,
        finished: null,
        itemsUsed: 0,
      })),
      items: Array(players).fill(null),
      order: Array.from({ length: players }, (_, i) => i),
      end: 3600,
    };
  },
  step(s, inputs, { tick, dt, random }) {
    s.tick = tick;
    if (tick <= 60) return s;
    for (const [i, frame] of inputs.entries()) {
      const car = s.cars[i]!;
      if (car.finished !== null) continue;
      if (frame.commands.some((c) => c.value === "use") && s.items[i]) {
        const item = s.items[i];
        s.items[i] = null;
        car.itemsUsed++;
        if (item === "turbo") car.boost = tick + 40;
        if (item === "shield") car.shield = tick + 60;
        if (item === "pulse") {
          const target = s.cars
            .filter(
              (c) =>
                c.finished === null &&
                c.distance > car.distance &&
                c.distance - car.distance <= 90,
            )
            .sort((a, b) => a.distance - b.distance)[0];
          if (target) {
            if (target.shield > tick) target.shield = 0;
            else target.slow = tick + 20;
          }
        }
      }
    }
    for (const [i, frame] of inputs.entries()) {
      const c = s.cars[i]!;
      if (c.finished !== null) continue;
      const input = (frame.control ?? {}) as Record<string, unknown>;
      const steer = input.steer === 1 ? 1 : input.steer === -1 ? -1 : 0;
      c.x = Math.max(
        -1.18,
        Math.min(
          1.18,
          c.x + (steer * 1.7 - bend(c.distance) * c.speed * 0.012) * dt,
        ),
      );
      const target =
        Math.abs(c.x) > 1 ? 16 : c.slow > tick ? 12 : c.boost > tick ? 73 : 52;
      const desired =
        input.brake === true ? 0 : input.gas === true ? target : 0;
      c.speed += Math.max(
        -(input.brake === true ? 65 : 30) * dt,
        Math.min(27 * dt, desired - c.speed),
      );
      const prev = c.distance;
      c.distance += c.speed * dt;
      if (c.distance >= finish) {
        c.finished = tick - 1 + (finish - prev) / (c.speed * dt);
        c.distance = finish;
        c.speed = 0;
        s.end = Math.min(s.end, tick + 300);
      } else if (
        Math.floor(prev / 100) < Math.floor(c.distance / 100) &&
        !s.items[i]
      )
        s.items[i] = items[random.int(items.length)]!;
    }
    s.order.sort(
      (a, b) =>
        (s.cars[a]!.finished ?? Infinity) - (s.cars[b]!.finished ?? Infinity) ||
        s.cars[b]!.distance - s.cars[a]!.distance ||
        a - b,
    );
    return s;
  },
  view(s, seat) {
    return {
      tick: s.tick,
      cars: s.cars,
      order: s.order,
      item: seat === null ? null : (s.items[seat] ?? null),
    };
  },
  outcome(s) {
    if (s.tick >= s.end || s.cars.every((c) => c.finished !== null))
      return {
        results: s.cars.map((_, i) => (i === s.order[0] ? "win" : "loss")),
      };
  },
});
