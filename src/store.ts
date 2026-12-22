import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { getShanghaiTime } from "./time.js";
import type { ThsPost } from "./types.js";

export interface MonitorState {
  lastSavedAt: number;
  lastSavedId: string;
  lastNotifiedAt: number;
}

const initialState = (): MonitorState => ({
  lastSavedAt: 0,
  lastSavedId: "",
  lastNotifiedAt: 0,
});

const statePath = (dataDir: string) => path.join(dataDir, "state.json");

export async function readState(dataDir: string): Promise<MonitorState> {
  try {
    const state = JSON.parse(await readFile(statePath(dataDir), "utf8")) as Partial<MonitorState>;
    return {
      lastSavedAt: Number(state.lastSavedAt) || 0,
      lastSavedId: typeof state.lastSavedId === "string" ? state.lastSavedId : "",
      lastNotifiedAt: Number(state.lastNotifiedAt) || 0,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return initialState();
    throw error;
  }
}

export async function writeState(dataDir: string, state: MonitorState): Promise<void> {
  await mkdir(dataDir, { recursive: true });
  const destination = statePath(dataDir);
  const temporary = `${destination}.tmp`;
  await writeFile(temporary, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  await rename(temporary, destination);
}

export async function savePost(dataDir: string, post: ThsPost): Promise<string> {
  const time = getShanghaiTime(post.publishedAt);
  const directory = path.join(dataDir, time.directory);
  const destination = path.join(directory, time.filename);
  await mkdir(directory, { recursive: true });
  await writeFile(destination, `${post.content}\n`, "utf8");
  return destination;
}
