function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
function unique(rows, k) {
  let m = new Map();
  for (const r of rows) {
    let id = r[k];
    check((typeof id !== "string" || id.trim()) && !m.has(id), "Blank or duplicate " + k + " " + id);
    m.set(id, r);
  }
  return m;
}
function bucket(rows, key) {
  let m = new Map();
  for (const r of rows) {
    let k = key(r);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return m;
}
function sum(a, f) {
  return a.reduce((s, x) => s + f(x), 0);
}
export const example = {
  orders: [
    { id: "A", key: "R", amount: 10 },
    { id: "B", key: "R", amount: 20 },
    { id: "C", key: "Z", amount: 5 },
  ],
  tags: [
    { key: "R", tag: "East" },
    { key: "R", tag: "Retail" },
    { key: "H", tag: "Old" },
  ],
};
// Work in integer units of the finest input decimal. Only round when returning table values.
function decimalScale(values) {
  function parts(value) {
    const [digits, power = "0"] = String(value).split("e");
    const fraction = digits.split(".")[1] || "";
    return [digits.replace(".", ""), Number(power) - fraction.length];
  }
  let scale = 0;
  for (const v of values) scale = Math.max(scale, -parts(v)[1]);
  return {
    units(value) {
      const [digits, power] = parts(value);
      return BigInt(digits) * 10n ** BigInt(power + scale);
    },
    number(value) {
      const result = Number(String(value) + "e-" + scale);
      check(Number.isFinite(result), "Result too large. Rescale the input units.");
      return result;
    },
  };
}
export function analyze({ orders, tags }) {
  unique(orders, "id");
  const { units, number } = decimalScale(orders.map((o) => o.amount));
  const totals = { original: 0n, joined: 0n, lost: 0n, extra: 0n };
  let membershipRepair = [],
    labelWeights = [];
  let right = bucket(tags, (r) => r.key),
    left = bucket(orders, (r) => r.key),
    ledger = [],
    allocation = [];
  for (let key of new Set([...left.keys(), ...right.keys()])) {
    check(key.trim(), "Empty join key");
    let l = left.get(key) || [],
      r = right.get(key) || [],
      amount = l.reduce((s, x) => s + units(x.amount), 0n),
      original = number(amount),
      copies = r.length;
    const joined = amount * BigInt(copies);
    const extra = amount * BigInt(Math.max(0, copies - 1));
    totals.original += amount;
    totals.joined += joined;
    totals.lost += copies ? 0n : amount;
    totals.extra += extra;
    const counts = new Map();
    for (const { tag } of r) counts.set(tag, (counts.get(tag) || 0) + 1);
    const distinct = counts.size;
    membershipRepair.push({
      key,
      rawTags: copies,
      distinct,
      removed: copies - distinct,
      rows: l.length * distinct,
      joined: number(amount * BigInt(distinct)),
      removedAmount: number(amount * BigInt(copies - distinct)),
      singleMatchOrders: distinct === 1 ? l.length : 0,
      droppedOrders: distinct ? 0 : l.length,
      stillRepeated: l.length * Math.max(0, distinct - 1),
      action: !l.length
        ? "Check orphan mapping"
        : !distinct
          ? "Find missing mapping"
          : distinct > 1
            ? "Choose allocation rule"
            : copies > 1
              ? "Remove duplicate pair"
              : "Keep",
    });
    for (const [tag, occurrences] of counts) {
      const byRow = original * (occurrences / copies),
        byLabel = original / distinct;
      labelWeights.push({ key, tag, occurrences, byRow, byLabel, change: byLabel - byRow });
    }
    ledger.push({
      key,
      orders: l.length,
      tags: copies,
      rows: l.length * copies,
      unmatchedOrders: copies ? 0 : l.length,
      extraCopies: l.length * Math.max(0, copies - 1),
      original,
      joined: number(joined),
      lost: copies ? 0 : original,
      extra: number(extra),
      status: !l.length ? "Only tags" : !copies ? "Dropped" : copies > 1 ? "Repeated" : "One match",
    });
    check(allocation.length + l.length * Math.max(1, copies) <= 100000, "Over 100,000 output rows");
    for (let o of l)
      for (let t of copies ? r : [{ tag: "(unmatched)" }])
        allocation.push({
          id: o.id,
          key,
          tag: t.tag,
          amount: o.amount,
          allocated: copies ? o.amount / copies : 0,
          unmatched: copies ? 0 : o.amount,
        });
  }
  return {
    summary: [
      Object.fromEntries(
        ["rows", "unmatchedOrders", "extraCopies", "original", "joined", "lost", "extra"].map((k) => [
          k,
          Object.hasOwn(totals, k) ? number(totals[k]) : sum(ledger, (r) => r[k]),
        ]),
      ),
    ],
    ledger,
    allocation,
    membershipRepair,
    repairedTotals: [
      {
        orders: orders.length,
        singleMatch: sum(membershipRepair, (r) => r.singleMatchOrders),
        dropped: sum(membershipRepair, (r) => r.droppedOrders),
        multiLabel:
          sum(ledger, (r) => r.orders) - sum(membershipRepair, (r) => r.singleMatchOrders + r.droppedOrders),
        removedPairs: sum(membershipRepair, (r) => r.removed),
        remainingCopies: sum(membershipRepair, (r) => r.stillRepeated),
      },
    ],
    labelWeights,
  };
}
