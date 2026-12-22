import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { checkForUpdates } from "../src/monitor.js";
import { readState } from "../src/store.js";
import type { ThsPost } from "../src/types.js";

const post: ThsPost = {
  id: "2437536499",
  publishedAt: 1797934831000,
  content: "最新帖子正文",
  url: "https://example.com/post",
};

test("相同发布时间只保存并通知一次", async () => {
  const dataDir = await mkdtemp(path.join(tmpdir(), "marketmoss-"));
  let notifications = 0;
  const options = {
    dataDir,
    fetchLatest: async () => post,
    notify: async () => {
      notifications += 1;
    },
  };

  try {
    assert.equal(await checkForUpdates(options), "notified");
    assert.equal(await checkForUpdates(options), "unchanged");
    assert.equal(notifications, 1);
    assert.equal(
      await readFile(path.join(dataDir, "2026_1222", "18:20_res.txt"), "utf8"),
      "最新帖子正文\n",
    );
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("邮件失败后保留文件并在下一轮重试通知", async () => {
  const dataDir = await mkdtemp(path.join(tmpdir(), "marketmoss-"));
  let notifications = 0;

  try {
    await assert.rejects(
      checkForUpdates({
        dataDir,
        fetchLatest: async () => post,
        notify: async () => {
          throw new Error("SMTP unavailable");
        },
      }),
      /SMTP unavailable/,
    );

    let state = await readState(dataDir);
    assert.equal(state.lastSavedAt, post.publishedAt);
    assert.equal(state.lastNotifiedAt, 0);

    await checkForUpdates({
      dataDir,
      fetchLatest: async () => post,
      notify: async () => {
        notifications += 1;
      },
    });
    state = await readState(dataDir);
    assert.equal(state.lastNotifiedAt, post.publishedAt);
    assert.equal(notifications, 1);
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});
