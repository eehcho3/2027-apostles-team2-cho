// 미리보기: 화면(vite, 5173)을 바로 띄우고, 로컬 D1 준비 → wrangler dev(8787, /api)는 그 뒤에 병렬로.
// dist 가 없으면 wrangler 가 assets.directory 오류로 죽으므로 먼저 만든다. 한쪽이 죽어도 다른 쪽은 유지한다.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, unwatchFile, watchFile } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

mkdirSync("dist", { recursive: true });
const envFile = process.env.BAZE_SECRETS_FILE ?? join(homedir(), ".config/factchat/project.env");
const procs = new Set();
const run = (cmd, args) => {
  const proc = spawn(cmd, args, { stdio: "inherit" });
  procs.add(proc);
  proc.once("exit", () => procs.delete(proc));
  return proc;
};
let worker;
let stopping = false;
let restarting = false;
function startWorker() {
  if (stopping) return;
  const args = ["node_modules/wrangler/bin/wrangler.js", "dev", "--ip", "0.0.0.0", "--port", "8787"];
  if (existsSync(envFile)) args.push("--env-file", envFile);
  worker = run(process.execPath, args);
}
run(process.execPath, ["node_modules/vite/bin/vite.js", "--strictPort"]);
run(process.execPath, ["scripts/db-init.mjs"]).on("exit", code => {
  if (code) console.error(`db-init exited ${code}; starting the API anyway`);
  startWorker();
  watchFile(envFile, { interval: 1000 }, () => {
    if (stopping || restarting) return;
    if (!worker || worker.exitCode !== null || worker.signalCode !== null) { startWorker(); return; }
    restarting = true;
    worker.once("exit", () => { restarting = false; startWorker(); });
    worker.kill("SIGTERM");
  });
});
const stop = () => { stopping = true; unwatchFile(envFile); for (const p of procs) p.kill("SIGTERM"); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
