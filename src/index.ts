import { setTimeout as delay } from "node:timers/promises";
import path from "node:path";
import { createNotificationSender } from "./mailer.js";
import { checkForUpdates } from "./monitor.js";
import { DEFAULT_USER_CODE, fetchLatestThsPost } from "./ths.js";

function readDuration(name: string, fallback: number): number {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} 必须是非负数字`);
  }
  return value;
}

async function main(): Promise<void> {
  const intervalMs = readDuration("POLL_INTERVAL_MS", 30_000);
  const durationMs = readDuration("POLL_DURATION_MS", 0);
  const dataDir = path.resolve(process.env.DATA_DIR ?? "data/ths");
  const userCode = process.env.THS_USER_CODE?.trim() || DEFAULT_USER_CODE;
  const notify = createNotificationSender();
  const deadline = Date.now() + durationMs;
  let succeeded = 0;
  let failed = 0;

  while (true) {
    const pollStartedAt = Date.now();
    try {
      await checkForUpdates({
        dataDir,
        fetchLatest: () => fetchLatestThsPost(userCode),
        notify,
      });
      succeeded += 1;
    } catch (error) {
      failed += 1;
      console.error("本轮检查失败：", error);
    }

    if (durationMs === 0) break;

    const nextPollAt = pollStartedAt + intervalMs;
    if (nextPollAt > deadline) {
      await delay(Math.max(0, deadline - Date.now()));
      break;
    }
    await delay(Math.max(0, nextPollAt - Date.now()));
  }

  if (succeeded === 0 && failed > 0) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
