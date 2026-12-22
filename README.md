# MarketMoss

使用 TypeScript 定时监控同花顺个人主页的最新非置顶帖子，保存纯文本快照，并通过 QQ 邮箱发送新帖通知。

## GitHub Actions

工作流位于 `.github/workflows/ths-monitor.yml`，每 30 分钟由 GitHub 触发一次，每次运行约 29 分钟，内部每 30 秒轮询一次。GitHub 的定时任务可能排队延迟或漏触发，不能保证严格实时的 30 秒间隔。

在仓库的 **Settings → Secrets and variables → Actions** 中添加：

- `SMTP_USERNAME`：发件 QQ 邮箱，同时也是默认收件邮箱。
- `SMTP_PASSWORD`：QQ 邮箱的 SMTP 授权码，不是登录密码。

通知将发送至 `SMTP_USERNAME` 配置的邮箱。工作流需要 `contents: write` 权限，用于将新帖和去重状态提交到 `data/ths`；不会提交其他路径的修改。

## 本地运行

需要 Node.js 22 或更高版本。

```bash
npm ci
npm test
SMTP_USERNAME="你的QQ邮箱" SMTP_PASSWORD="SMTP授权码" npm start
```

本地默认只检查一次。需要持续轮询时，可设置 `POLL_DURATION_MS=1740000`（29 分钟）；`POLL_INTERVAL_MS` 默认是 `30000`。也可以通过 `DATA_DIR` 修改数据目录。

## 数据格式

帖子按北京时间保存，图片不会写入文件：

```text
data/ths/
├── 2026_1222/
│   └── 18:20_res.txt
└── state.json
```

`state.json` 分别记录最近保存和最近通知的发布时间。相同发布时间不会重复保存或通知；邮件发送失败时，会在下一轮重试通知。
