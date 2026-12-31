import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readStandards } from "./standards.ts";

describe("standards reader", () => {
  it("returns one ordered entry for each published standard", () => {
    const table = readStandards();
    expect(table.source).toBe("site/data/standards.json");
    const data = JSON.parse(readFileSync(path.resolve("..", table.source), "utf8")) as {
      id: string;
      requirement: string;
      status: string;
    }[];
    expect(data.length).toBeGreaterThan(0);
    expect(new Set(data.map((item) => item.id)).size).toBe(data.length);
    expect(table).toEqual({
      source: table.source,
      total: data.length,
      met: data.filter((item) => item.status === "met").length,
      items: data.map(({ id, requirement, status }) => ({ id, requirement, status })),
    });
    for (const item of table.items) {
      expect(item.id).toMatch(/^\w+\.s\d+$/);
      expect(item.requirement.trim()).not.toBe("");
      expect(["met", "partial"]).toContain(item.status);
    }
  });
});
