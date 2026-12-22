import type { NotifyPost } from "./mailer.js";
import { readState, savePost, writeState } from "./store.js";
import { fetchLatestThsPost } from "./ths.js";
import type { ThsPost } from "./types.js";

interface CheckOptions {
  dataDir: string;
  fetchLatest?: () => Promise<ThsPost>;
  notify: NotifyPost;
}

export async function checkForUpdates({
  dataDir,
  fetchLatest = fetchLatestThsPost,
  notify,
}: CheckOptions): Promise<"unchanged" | "notified"> {
  const [state, post] = await Promise.all([readState(dataDir), fetchLatest()]);

  if (post.publishedAt <= state.lastNotifiedAt) {
    console.log(`没有新帖子，当前发布时间：${new Date(post.publishedAt).toISOString()}`);
    return "unchanged";
  }

  if (post.publishedAt > state.lastSavedAt) {
    const destination = await savePost(dataDir, post);
    state.lastSavedAt = post.publishedAt;
    state.lastSavedId = post.id;
    await writeState(dataDir, state);
    console.log(`帖子已保存：${destination}`);
  }

  await notify(post);
  state.lastNotifiedAt = post.publishedAt;
  await writeState(dataDir, state);
  return "notified";
}
