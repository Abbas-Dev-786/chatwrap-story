import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const check = (env: Record<string, string>) =>
  spawnSync(process.execPath, ["scripts/check-netlify-env.mjs"], { env, encoding: "utf8" });

describe("Netlify deployment readiness", () => {
  it("blocks deployment when the server credential is missing", () => {
    const result = check({
      VITE_SUPABASE_URL: "https://example.test",
      VITE_SUPABASE_PUBLISHABLE_KEY: "test-public-key",
      SUPABASE_URL: "https://example.test",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });

  it("accepts a configured server without disclosing credential values", () => {
    const result = check({
      VITE_SUPABASE_URL: "https://example.test",
      VITE_SUPABASE_PUBLISHABLE_KEY: "test-public-key",
      SUPABASE_URL: "https://example.test",
      SUPABASE_SERVICE_ROLE_KEY: "test-only-not-a-real-credential",
    });
    expect(result.status).toBe(0);
    expect(result.stdout + result.stderr).not.toContain("test-only-not-a-real-credential");
  });

  it("rejects blank environment variables", () => {
    const result = check({ SUPABASE_SERVICE_ROLE_KEY: "  " });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });
});