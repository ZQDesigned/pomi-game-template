// Local preview executes the developer's own project on this computer.
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

export async function loadRules() {
  const bundle = JSON.parse(
    await readFile(new URL("../dist/release.json", import.meta.url), "utf8"),
  );
  const reduce =
    bundle.manifest.authority === "platform"
      ? (input) =>
          runInNewContext(
            bundle.server + "\n;PomiGame.default(JSON.parse(input))",
            { input: JSON.stringify(input) },
            { timeout: 200 },
          )
      : (await import("../dist/server.mjs")).default;
  return { bundle, reduce };
}
