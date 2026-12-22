import assert from "node:assert/strict";
import test from "node:test";
import { parseThsResponse, toPlainText } from "../src/ths.js";
import { getShanghaiTime } from "../src/time.js";

test("将正文转换为纯文本并忽略图片", () => {
  const html =
    '<span>$二六三(002467)$</span><br />第一行&nbsp;内容<br>第二行<img src="image.jpg" />';
  assert.equal(toPlainText(html), "$二六三(002467)$\n第一行 内容\n第二行");
});

test("跳过置顶内容并选取最新帖子", () => {
  const post = parseThsResponse({
    status_code: 0,
    data: {
      contents: [
        {
          info: { id: "pinned", ctime: 1797934831000, top: true },
          abstract: { content: "置顶" },
        },
        {
          info: {
            id: "latest",
            ctime: 1797921342000,
            top: false,
            jump_url: "https://example.com/post",
          },
          abstract: { content: "第一行<br />第二行" },
        },
        {
          info: { id: "older", ctime: 1797908388000, top: false },
          abstract: { content: "旧帖子" },
        },
      ],
    },
  });

  assert.deepEqual(post, {
    id: "latest",
    publishedAt: 1797921342000,
    content: "第一行\n第二行",
    url: "https://example.com/post",
  });
});

test("按上海时区生成存储路径和显示时间", () => {
  assert.deepEqual(getShanghaiTime(1797934831000), {
    directory: "2026_1222",
    filename: "18:20_res.txt",
    display: "2026-12-22 18:20",
  });
});
