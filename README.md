# Join Toll

Rehearse joins on uneven exports and attribute every lost row and inflated total to the keys responsible.

A dashboard analyst joins two orders worth 10 and 20 to two tags. Revenue becomes 60 instead of 30. A missing order for 5 could conceal part of that inflation.

## Separate duplicate tags from real memberships

Added an exact membership repair rehearsal and a comparison of both allocation rules. Adding one more East row for R leaves two labels. Its equal-label allocation is 15, versus 20 when every row gets a share.

A post-repair count separates single-match orders, missing mappings and genuine multiple memberships. Overall amounts now retain small signed balances across large offsetting keys.

![Join Toll offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `membershipRepair` in Results. Inspect removed and stillRepeated. Then open labelWeights to compare splitting the total by raw rows or by distinct labels before changing the mapping.

Use repairedTotals to reconcile the number of input orders before allocating any multi-label totals.

Matching is literal. Equal shares are a policy choice and do not determine true attribution. The totals count orders once even when several distinct labels remain.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**Correct the Retail join key** — Reassign Retail from R to Z. Each of the three orders now matches once, preserving all 35 units without duplicates or losses.

Choose **Compare examples** to load the second case and inspect `summary`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Check unmatched orders and extra copies alongside amounts. Positive and negative amounts can cancel even when the join drops or repeats records.

## Input reference

- **`orders`** · id identifies a unique row, key is the join value, amount is a signed numeric measure.
  
  Headers — `id`, `key`, `amount`
- **`tags`** · key matches orders and tag names the right-side occurrence. Repeated entries count separately.
  
  Headers — `key`, `tag`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `summary` · 1 sample rows
- `ledger` · 3 sample rows
- `allocation` · 5 sample rows
- `membershipRepair` · 3 sample rows
- `repairedTotals` · 1 sample rows
- `labelWeights` · 3 sample rows

First row of `membershipRepair` from the included example

```json
{
  "key": "R",
  "rawTags": 2,
  "distinct": 2,
  "removed": 0,
  "rows": 4,
  "joined": 60,
  "removedAmount": 0,
  "singleMatchOrders": 0,
  "droppedOrders": 0,
  "stillRepeated": 2,
  "action": "Choose allocation rule"
}
```

Check the summary and per-key ledger. Review unmatched tags and use the allocation to test additive reporting before removing duplicate labels and rerunning.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv membershipRepair
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace orders=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `join-toll --demo`. Remove it with `npm uninstall --global join-toll`.

## Method and limits

Index tags by exact key. For each order compute joined row count, original and repeated measures, dropped value and extra copies. Aggregate by key including right-only keys. Allocate each matched amount equally across matching tags for a separate additive view.

Equal shares are hypothetical. Use common units and nonempty textual keys. Ordinary floating point is unsuitable for exact settlements.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
