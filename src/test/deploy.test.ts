// @vitest-environment node
import { describe, expect, it } from "vitest";
import { postgresUrl } from "@/server/db";
import { clientIp } from "@/server/request";

describe("deployment helpers", () => {
  it("strips libpq-only parameters from hosted Postgres URLs", () => {
    const url = postgresUrl("postgresql://u:p%40ss@ep-x.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require");
    expect(url).toBe("postgresql://u:p%40ss@ep-x.eu-central-1.aws.neon.tech/neondb?sslmode=require");
  });

  it("takes the client IP from the proxy, not from what the client sent", () => {
    // The client forged 1.1.1.1; the proxy appended the real address last.
    expect(clientIp(undefined, "1.1.1.1, 203.0.113.9", "10.0.0.2")).toBe("203.0.113.9");
    expect(clientIp(undefined, undefined, "10.0.0.2")).toBe("10.0.0.2");
    expect(clientIp("198.51.100.4", "1.1.1.1", "10.0.0.2")).toBe("198.51.100.4");
  });
});
