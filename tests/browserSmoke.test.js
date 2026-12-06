import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createServer } from "vite";

const edge = [process.env["ProgramFiles(x86)"], process.env.ProgramFiles, process.env.LOCALAPPDATA]
  .filter(Boolean)
  .map((root) => join(root, "Microsoft", "Edge", "Application", "msedge.exe"))
  .find(existsSync);

test("Edge renders the Capture panel outside Tauri", { skip: !edge && "Microsoft Edge is unavailable" }, async (t) => {
  const profile = await mkdtemp(join(tmpdir(), "oculus-browser-"));
  const server = await createServer({ server: { host: "127.0.0.1", port: 0, hmr: false } });
  t.after(async () => {
    await server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  });
  await server.listen();
  const { port } = server.httpServer.address();
  const dom = await new Promise((resolve, reject) => {
    const browser = spawn(edge, [
      "--headless", "--disable-gpu", "--no-first-run", `--user-data-dir=${profile}`,
      "--virtual-time-budget=10000", "--dump-dom", `http://127.0.0.1:${port}/`,
    ], { windowsHide: true, timeout: 25_000 });
    let stdout = "";
    let stderr = "";
    browser.stdout.setEncoding("utf8").on("data", (chunk) => { stdout += chunk; });
    browser.stderr.setEncoding("utf8").on("data", (chunk) => { stderr += chunk; });
    browser.on("error", reject);
    browser.on("close", (code) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(`Edge exited with ${code}\n${stderr}`));
    });
  });
  assert.match(dom, /<h1[^>]*>Capture Source<\/h1>/);
  assert.doesNotMatch(dom, />UI Error</);
});
