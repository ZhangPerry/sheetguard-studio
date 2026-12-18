import assert from "node:assert/strict";
import { parseCsv, auditTable, toRagMarkdown } from "../mcp/server.mjs";

const sample = `SKU,Order_ID,Batch_Code,Product_Name,Formula_Note
00127,482910482910482918,1E04,"Bottle <A&B>",=SUM(A1:A2)
00098,482910482910482999,2E05,"Mug | Ceramic",Safe`;

const rows = parseCsv(sample);
assert.equal(rows.length, 3);

const report = auditTable(rows);
assert.equal(report.issueCount, 7, `Expected 7 Excel hazards, got ${report.issueCount}`);
assert.ok(report.issues.some((i) => i.risk === "LEADING_ZERO_STRIP" && i.value === "00127"));
assert.ok(report.issues.some((i) => i.risk === "LONG_ID_PRECISION_LOSS" && i.value === "482910482910482918"));
assert.ok(report.issues.some((i) => i.risk === "SCIENTIFIC_NOTATION_CORRUPTION" && i.value === "1E04"));
assert.ok(report.issues.some((i) => i.risk === "CSV_FORMULA_INJECTION"));

const md = toRagMarkdown(rows, "markdown");
assert.ok(md.includes("| 00127 | 482910482910482918 | 1E04 |"));
assert.ok(md.includes("Mug \\| Ceramic"));

const xml = toRagMarkdown(rows, "claude_xml");
assert.ok(xml.includes("Bottle &lt;A&amp;B&gt;"));
assert.ok(!xml.includes("Bottle <A&B>"));

console.log("SHEETGUARD_TESTS_PASS: 4/4 assertions verified (leading-zero, 18-digit ID, 1E04, XML escape)");
