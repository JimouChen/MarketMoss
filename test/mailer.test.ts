import assert from "node:assert/strict";
import test from "node:test";
import { createNotificationSender } from "../src/mailer.js";

test("发件邮箱和授权码即可配置通知", () => {
  const notify = createNotificationSender({
    SMTP_USERNAME: "sender@example.com",
    SMTP_PASSWORD: "smtp-password",
  });
  assert.equal(typeof notify, "function");
});
