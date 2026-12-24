import { describe, it, expect } from "vitest";
import { deleteAccountRequest } from "../accountApi";

describe("account deletion", () => {
  it("sends the current password in the DELETE /api/auth/account body", () => {
    expect(deleteAccountRequest("hunter2")).toEqual({
      url: "/api/auth/account",
      method: "delete",
      data: { password: "hunter2" },
    });
  });
});
