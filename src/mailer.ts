import nodemailer from "nodemailer";
import { getShanghaiTime } from "./time.js";
import type { ThsPost } from "./types.js";

export type NotifyPost = (post: ThsPost) => Promise<void>;

export function createNotificationSender(
  env: NodeJS.ProcessEnv = process.env,
): NotifyPost {
  const username = env.SMTP_USERNAME?.trim();
  const password = env.SMTP_PASSWORD?.trim();
  const recipient = env.MAIL_TO?.trim() || "neaya1024@qq.com";

  if (!username || !password) {
    throw new Error("请配置 SMTP_USERNAME 和 SMTP_PASSWORD");
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.qq.com",
    port: 465,
    secure: true,
    auth: { user: username, pass: password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  return async (post) => {
    const publishedAt = getShanghaiTime(post.publishedAt).display;
    const result = await transporter.sendMail({
      from: username,
      to: recipient,
      subject: `[MarketMoss] 同花顺新帖子 ${publishedAt}`,
      text: `发布时间：${publishedAt}\n帖子链接：${post.url}\n\n${post.content}\n`,
    });
    console.log(`邮件已发送至 ${recipient}，messageId=${result.messageId}`);
  };
}
