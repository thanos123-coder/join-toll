# Join Toll

Engineering and data · Product report · Version 0.2.0 · 15 December 2026

**Rehearse joins on uneven exports and attribute every lost row and inflated total to the keys responsible.**

## Who would open it

A dashboard analyst joins two orders worth 10 and 20 to two tags. Revenue becomes 60 instead of 30. A missing order for 5 could conceal part of that inflation.

## Separate duplicate tags from real memberships

A report can be inflated because one order legitimately carries two tags, or because an export accidentally duplicated the same tag. The original ledger reports extra copies in both situations. An analyst needs to know how much damage removing exact duplicate memberships would actually fix and which keys still need a business decision.

Added an exact membership repair rehearsal and a comparison of both allocation rules.

Select `membershipRepair` in **Results**. Inspect removed and stillRepeated. Then open labelWeights to compare splitting the total by raw rows or by distinct labels before changing the mapping.

**Worked example** — Adding one more East row for R leaves two labels. Its equal-label allocation is 15, versus 20 when every row gets a share.

## Research and comparison

* [Kimball Group · Bridge table detours](https://www.kimballgroup.com/2014/05/design-tip-166-potential-bridge-table-detours/) — Associating the entire measure with each of several dimension values overstates the grouped measure. The allocation rule matters whenever multiple true memberships survive.

* [pandas · Merge cardinality](https://pandas.pydata.org/docs/reference/api/pandas.merge.html) — The many-to-one validation checks uniqueness on the right join key. Removing duplicate key and tag pairs alone cannot guarantee that condition.

A merge precondition can reject repeated right keys. The existing allocation goes further and divides the amount across matching rows. But duplicated rows then quietly give one label more weight, even though the grand total reconciles.

## Design and verification for version 0.2

Show both the result of removing repeated memberships and an allocation by distinct label. Expose which keys still fan out and where to take missing mappings for review.

Index labels by exact text inside each join bucket, aggregate before joining and allocate a key’s sum once per distinct label. Contrast raw row weight with equal label weight. Count duplicates even if all amounts cancel. Work is linear in input plus the already bounded joined rows.

**Check this case** — In the sample add another East on R. The raw join produces six R rows worth 90. Deduplicating memberships leaves four worth 60. Equal label allocations become 15 and 15 instead of 20 and 10. Z still drops 5. Opposite signed orders must still flag fan-out.

Equal label weight is a rehearsal assumption. Case and whitespace may have meaning, so the repair preserves literal labels and does not rewrite either input.

**Implementation limits** — Matching is literal. Equal shares are a policy choice and do not determine true attribution.

## Follow-up review

A post-repair count separates single-match orders, missing mappings and genuine multiple memberships. Overall amounts now retain small signed balances across large offsetting keys.

Use repairedTotals to reconcile the number of input orders before allocating any multi-label totals.

**Regression case** — When both R tags are East, two orders have one effective match and the unmatched Z order still needs a decision.

The totals count orders once even when several distinct labels remain.

## Alternate example · Correct the Retail join key

Reassign Retail from R to Z. Each of the three orders now matches once, preserving all 35 units without duplicates or losses.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `summary` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Check unmatched orders and extra copies alongside amounts. Positive and negative amounts can cancel even when the join drops or repeats records.

## Why build a separate tool

Trace each original amount through the join. Compare the raw result with a hypothetical allocation that preserves the matched total.

Try that task with [OpenRefine/OpenRefine](https://github.com/OpenRefine/OpenRefine) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`join cardinality stars:>=1000`](https://github.com/search?type=repositories&q=join+cardinality+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`join inflation stars:1..999`](https://github.com/search?type=repositories&q=join+inflation+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`orders`** — id identifies a unique row, key is the join value, amount is a signed numeric measure.

* **`tags`** — key matches orders and tag names the right-side occurrence. Repeated entries count separately.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Index tags by exact key. For each order compute joined row count, original and repeated measures, dropped value and extra copies. Aggregate by key including right-only keys. Allocate each matched amount equally across matching tags for a separate additive view.

## What to do with the result

Check the summary and per-key ledger. Review unmatched tags and use the allocation to test additive reporting before removing duplicate labels and rerunning.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`orders`** — `id` (string), `key` (string), `amount` (number)

* **`tags`** — `key` (string), `tag` (string)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`summary`** · 1 → 1 rows. `rows`, `unmatchedOrders`, `extraCopies`, `original`, `joined`, `lost`, `extra`.

* **`ledger`** · 3 → 3 rows. `key`, `orders`, `tags`, `rows`, `unmatchedOrders`, `extraCopies`, `original`, `joined`, `lost`, `extra`, `status`.

* **`allocation`** · 5 → 3 rows. `id`, `key`, `tag`, `amount`, `allocated`, `unmatched`.

* **`membershipRepair`** · 3 → 3 rows. `key`, `rawTags`, `distinct`, `removed`, `rows`, `joined`, `removedAmount`, `singleMatchOrders`, `droppedOrders`, `stillRepeated`, `action`.

* **`repairedTotals`** · 1 → 1 rows. `orders`, `singleMatch`, `dropped`, `multiLabel`, `removedPairs`, `remainingCopies`.

* **`labelWeights`** · 3 → 3 rows. `key`, `tag`, `occurrences`, `byRow`, `byLabel`, `change`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Equal shares are hypothetical. Use common units and nonempty textual keys. Ordinary floating point is unsuitable for exact settlements.

## Acceptance cases

Two tags double 30 to 60. An untagged 5 contributes zero to the inner join. A tag without orders remains visible.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Opposite errors partially cancel
* Extra label preserves allocated sum
* Reject duplicate order
* Signed amounts can cancel while dropped and repeated orders remain
* Repeated memberships bias weights even when the totals reconcile
* Signed amounts cannot hide extra memberships
* Grouping preserves literal labels and empty sides
* Each order has exactly one disposition after removing duplicate memberships
* Totals retain small signed amounts across unrelated large keys in any order
* Duplicate tag amounts use the same decimal units as summary

## Pilot before broader release

Compare time to locate the first double count with a hand-built pivot on a historical export.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
