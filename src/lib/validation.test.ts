import { describe, expect, it } from "vitest";
import { normalizeDomain, validateColor, validateDomain, validateNewPassword } from "./validation";

describe("allowed domain", () => {
  it("accepts a plain domain", () => {
    expect(validateDomain("example.com")).toBeNull();
  });
  it("rejects empty, spaces, slashes and missing dot", () => {
    expect(validateDomain("")).not.toBeNull();
    expect(validateDomain("exa mple.com")).not.toBeNull();
    expect(validateDomain("example.com/shop")).not.toBeNull();
    expect(validateDomain("localhost")).not.toBeNull();
  });
  it("strips a pasted protocol and trailing slash", () => {
    expect(normalizeDomain(" https://Example.com/ ")).toBe("example.com");
  });
});

describe("widget colour", () => {
  it("accepts lowercase hex", () => {
    expect(validateColor("#4f46e5")).toBeNull();
  });
  it("rejects uppercase, short and non-hex values", () => {
    expect(validateColor("#4F46E5")).not.toBeNull();
    expect(validateColor("#fff")).not.toBeNull();
    expect(validateColor("indigo")).not.toBeNull();
  });
});

describe("new password", () => {
  it("needs matching confirmation and minimum length", () => {
    expect(validateNewPassword("longenough1", "longenough1")).toBeNull();
    expect(validateNewPassword("short", "short")).not.toBeNull();
    expect(validateNewPassword("longenough1", "different11")).not.toBeNull();
  });
});
