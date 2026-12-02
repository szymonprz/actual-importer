import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActualLedger } from "./actual.js";

const runQuery = vi.hoisted(() => vi.fn());

vi.mock("@actual-app/api", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  runQuery,
}));

describe("ActualLedger.findByImportedIds", () => {
  beforeEach(() => runQuery.mockReset());

  it("includes split parents, which keep the bank line's imported_id", async () => {
    runQuery.mockResolvedValue({ data: [{ id: "parent-1", imported_id: "abc" }] });

    const found = await new ActualLedger().findByImportedIds("acct", ["abc"]);

    expect(found).toEqual(new Map([["abc", "parent-1"]]));
    const query = runQuery.mock.calls[0][0].serialize();
    expect(query.tableOptions).toEqual({ splits: "all" });
    expect(query.filterExpressions).toEqual([
      { account: "acct", imported_id: { $oneof: ["abc"] } },
    ]);
  });

  it("does not query when there are no ids", async () => {
    expect(await new ActualLedger().findByImportedIds("acct", [])).toEqual(new Map());
    expect(runQuery).not.toHaveBeenCalled();
  });
});
