import test from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("opposite errors partially cancel", () => {
  const x = structuredClone(example);
  assert.deepEqual(analyze(x).summary[0], {
    rows: 4,
    unmatchedOrders: 1,
    extraCopies: 2,
    original: 35,
    joined: 60,
    lost: 5,
    extra: 30,
  });
});
test("extra label preserves allocated sum", () => {
  const x = structuredClone(example);
  x.tags.push({ key: "R", tag: "VIP" });
  const sum = analyze(x).allocation.reduce((s, r) => s + r.allocated, 0);
  assert.ok(Math.abs(sum - 30) < 1e-12);
});
test("reject duplicate order", () => {
  const x = structuredClone(example);
  x.orders.push(x.orders[0]);
  assert.throws(() => analyze(x), /duplicate/);
});

test("Signed amounts can cancel while dropped and repeated orders remain", () => {
  const x = structuredClone(example);
  x.orders[1].amount = -10;
  x.orders.push({ id: "D", key: "Z", amount: -5 });
  const y = analyze(x).summary[0];
  assert.equal(y.lost, 0);
  assert.equal(y.extra, 0);
  assert.equal(y.unmatchedOrders, 2);
  assert.equal(y.extraCopies, 2);
});

test("repeated memberships bias weights even when the totals reconcile", () => {
  const x = structuredClone(example);
  x.tags.push({ ...x.tags[0] });
  const y = analyze(x);
  assert.equal(y.summary[0].joined, 90);
  assert.deepEqual(
    y.labelWeights.slice(0, 2).map((r) => [r.tag, r.byRow, r.byLabel]),
    [
      ["East", 20, 15],
      ["Retail", 10, 15],
    ],
  );
  assert.equal(y.membershipRepair[0].joined, 60);
  assert.equal(y.membershipRepair[0].removed, 1);
});
test("signed amounts cannot hide extra memberships", () => {
  const x = structuredClone(example);
  x.orders[1].amount = -10;
  assert.equal(analyze(x).membershipRepair[0].stillRepeated, 2);
});
test("grouping preserves literal labels and empty sides", () => {
  const x = structuredClone(example);
  x.tags[1].tag = "East ";
  const y = analyze(x);
  assert.equal(y.membershipRepair[0].distinct, 2);
  assert.equal(y.membershipRepair[1].action, "Find missing mapping");
  assert.equal(y.membershipRepair[2].action, "Check orphan mapping");
});

test("each order has exactly one disposition after removing duplicate memberships", () => {
  const x = structuredClone(example);
  x.orders[0].amount = 0.1;
  x.orders[1].amount = 0.2;
  x.tags[1].tag = "East";
  const y = analyze(x);
  assert.deepEqual(y.repairedTotals[0], {
    orders: 3,
    singleMatch: 2,
    dropped: 1,
    multiLabel: 0,
    removedPairs: 1,
    remainingCopies: 0,
  });
  assert.equal(y.ledger[0].original, 0.3);
  assert.equal(analyze(example).repairedTotals[0].multiLabel, 2);
});

test("totals retain small signed amounts across unrelated large keys in any order", () => {
  const orders = [5e15, 5e15, 1, -5e15, -5e15].map((amount, i) => ({
    id: String(i),
    key: String(i),
    amount,
  }));
  const tags = orders.map(({ key }) => ({ key, tag: "single" }));
  for (const list of [orders, [...orders].reverse()]) {
    const summary = analyze({ orders: list, tags }).summary[0];
    assert.equal(summary.original, 1);
    assert.equal(summary.joined, 1);
    const extra = analyze({ orders: list, tags: [...tags, ...tags] }).summary[0];
    assert.equal(extra.joined, 2);
    assert.equal(extra.extra, 1);
    assert.equal(analyze({ orders: list, tags: [] }).summary[0].lost, 1);
  }
});
test("duplicate tag amounts use the same decimal units as summary", () => {
  const r = analyze({
    orders: [{ id: "A", key: "x", amount: 0.1 }],
    tags: Array(3).fill({ key: "x", tag: "a" }),
  });
  assert.equal(r.ledger[0].joined, 0.3);
  assert.equal(r.summary[0].joined, 0.3);
  assert.equal(r.membershipRepair[0].removedAmount, 0.2);
});
