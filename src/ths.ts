import { convert } from "html-to-text";
import type { ThsPost } from "./types.js";

export const THS_PAGE_URL =
  "https://c.10jqka.com.cn/lgt/user_page/?user_code=1179giyc4jr06d6785e69e#/";
export const DEFAULT_USER_CODE = "1179giyc4jr06d6785e69e";

const THS_API_URL =
  "https://c.10jqka.com.cn/user_center/open/api/content/v2/get_by_uid";

interface ThsContentItem {
  info?: {
    id?: string | number;
    ctime?: number | string;
    top?: boolean;
    jump_url?: string;
    pc_jump_url?: string;
  };
  title?: { content?: string };
  abstract?: { content?: string };
}

interface ThsApiResponse {
  status_code?: number;
  status_msg?: string;
  data?: { contents?: ThsContentItem[] };
}

export function toPlainText(html: string): string {
  return convert(html, {
    wordwrap: false,
    selectors: [
      { selector: "img", format: "skip" },
      { selector: "a", options: { ignoreHref: true } },
    ],
  })
    .replace(/\r/g, "")
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
}

export function parseThsResponse(payload: unknown): ThsPost {
  const response = payload as ThsApiResponse;
  if (response.status_code !== 0) {
    throw new Error(
      `同花顺接口返回错误：${response.status_code ?? "unknown"} ${response.status_msg ?? ""}`.trim(),
    );
  }

  const contents = response.data?.contents;
  if (!Array.isArray(contents)) {
    throw new Error("同花顺接口缺少帖子列表");
  }

  const candidates = contents.flatMap((item) => {
    const info = item.info;
    const id = info?.id;
    const rawTime = Number(info?.ctime);
    if (
      info?.top === true ||
      (typeof id !== "string" && typeof id !== "number") ||
      !Number.isFinite(rawTime) ||
      rawTime <= 0
    ) {
      return [];
    }

    const publishedAt = rawTime < 10_000_000_000 ? rawTime * 1000 : rawTime;
    return [{ item, id: String(id), publishedAt }];
  });

  if (candidates.length === 0) {
    throw new Error("未获取到非置顶帖子");
  }

  const latest = candidates.reduce((current, candidate) =>
    candidate.publishedAt > current.publishedAt ? candidate : current,
  );
  const { item } = latest;
  const sections = [item.title?.content, item.abstract?.content].filter(
    (section): section is string => typeof section === "string" && section.length > 0,
  );

  return {
    id: latest.id,
    publishedAt: latest.publishedAt,
    content: sections.map(toPlainText).filter(Boolean).join("\n"),
    url: item.info?.jump_url ?? item.info?.pc_jump_url ?? THS_PAGE_URL,
  };
}

export async function fetchLatestThsPost(
  userCode = DEFAULT_USER_CODE,
): Promise<ThsPost> {
  const response = await fetch(THS_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://c.10jqka.com.cn",
      Referer: THS_PAGE_URL,
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
    body: JSON.stringify({ user_code: userCode }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new Error(`同花顺请求失败：HTTP ${response.status}`);
  }

  return parseThsResponse(await response.json());
}
