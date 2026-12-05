import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const check = (env: Record<string, string>) =>
  spawnSync(process.execPath, ["scripts/check-netlify-env.mjs"], { env, encoding: "utf8" });

describe("Netlify deployment readiness", () => {
  it("allows native Netlify storage without exporting a Cloud server credential", () => {
    const result = check({ CHATWRAP_STORAGE: "netlify-blobs" });
    expect(result.status).toBe(0);
  });
  it("rejects an unknown storage backend", () => {
    expect(check({ CHATWRAP_STORAGE: "unknown" }).status).toBe(1);
  });
  it("still blocks an explicitly configured external Cloud-compatible backend without private access", () => {
    const result = check({ CHATWRAP_STORAGE: "cloud", SUPABASE_URL: "https://example.test" });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });
  it("checks external credentials without disclosing values", () => {
    const result = check({
      CHATWRAP_STORAGE: "cloud",
      SUPABASE_URL: "https://example.test",
      SUPABASE_SERVICE_ROLE_KEY: "test-only-not-a-real-credential",
    });
    expect(result.status).toBe(0);
    expect(result.stdout + result.stderr).not.toContain("test-only-not-a-real-credential");
  });
});
