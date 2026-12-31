import { readFileSync } from "node:fs";
import path from "node:path";

export const REPOSITORY_ROOT = path.resolve(process.cwd(), "..");
export const STANDARDS_SOURCE = "site/data/standards.json";

export interface StandardItem {
  readonly id: string;
  readonly requirement: string;
  readonly status: "met" | "partial";
}

export interface StandardsTable {
  readonly source: string;
  readonly total: number;
  readonly met: number;
  readonly items: StandardItem[];
}

export function readStandards(root: string = REPOSITORY_ROOT): StandardsTable {
  const source = STANDARDS_SOURCE;
  const data: unknown = JSON.parse(readFileSync(path.join(root, source), "utf8"));
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error("Expected a nonempty list of standards");
  }
  const ids = new Set<string>();
  const items = data.map(({ id, requirement, status }: StandardItem) => {
    if (
      typeof id !== "string" ||
      !/^\w+\.s\d+$/.test(id) ||
      ids.has(id) ||
      typeof requirement !== "string" ||
      requirement.trim() === "" ||
      (status !== "met" && status !== "partial")
    ) {
      throw new Error("Invalid or duplicate standard");
    }
    ids.add(id);
    return { id, requirement, status };
  });
  return {
    source,
    total: items.length,
    met: items.filter((item) => item.status === "met").length,
    items,
  };
}
