import { describe, expect, it } from "vitest";
import { inviteLink, isPlausibleToken, tokenFromHash } from "./access";

const TOKEN = "github_pat_11ABCDEFG0123456789_abcdefghijklmnopqrstuvwxyz";

describe("access links", () => {
  it("round-trips a token through an invite link", () => {
    const link = inviteLink("https://example.github.io/japan-2027-web/", TOKEN);
    expect(link).toBe(`https://example.github.io/japan-2027-web/#acces=${TOKEN}`);
    expect(tokenFromHash(new URL(link).hash)).toBe(TOKEN);
  });

  it("drops an existing hash from the app URL", () => {
    expect(inviteLink("https://x.io/app/#/map", TOKEN)).toBe(`https://x.io/app/#acces=${TOKEN}`);
  });

  it("ignores router hashes and junk", () => {
    expect(tokenFromHash("#/map")).toBeNull();
    expect(tokenFromHash("")).toBeNull();
    expect(tokenFromHash("#acces=short")).toBeNull();
    expect(tokenFromHash("#acces=<script>alert(1)</script>aaaaaaaaaaaaaaaaaaaaaaaaaa")).toBeNull();
  });

  it("checks token shape", () => {
    expect(isPlausibleToken(TOKEN)).toBe(true);
    expect(isPlausibleToken("ghp_" + "a".repeat(36))).toBe(true);
    expect(isPlausibleToken("with space " + "a".repeat(30))).toBe(false);
  });
});
