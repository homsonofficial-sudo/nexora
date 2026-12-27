import { describe, expect, it } from "vitest";
import { buildInviteEmail } from "./email";

describe("buildInviteEmail", () => {
  it("includes workspace, role and link", () => {
    const mail = buildInviteEmail({
      to: "a@example.com",
      workspaceName: "Design Team",
      inviterEmail: "owner@example.com",
      role: "member",
      inviteUrl: "https://nexora.example/invite/abc",
    });
    expect(mail.subject).toContain("Design Team");
    expect(mail.text).toContain("https://nexora.example/invite/abc");
    expect(mail.html).toContain("Accept invitation");
  });

  it("escapes HTML in workspace names", () => {
    const mail = buildInviteEmail({
      to: "a@example.com",
      workspaceName: "<script>alert(1)</script>",
      inviterEmail: "owner@example.com",
      role: "viewer",
      inviteUrl: "https://nexora.example/invite/abc",
    });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
  });
});
