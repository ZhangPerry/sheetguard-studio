#!/usr/bin/env node
/**
 * SheetGuard Studio — Zero-Dependency Lightweight MCP Server (stdio JSON-RPC 2.0)
 * Tools:
 *   1. audit_csv_table: Detect leading-zero SKUs, scientific-notation traps (1E04, 16+ digit IDs), formula injection.
 *   2. convert_table_to_rag_markdown: Convert CSV/TSV into clean Markdown or XML-escaped Claude <table_data>.
 */
import readline from "node:readline";

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = "";
  let inQ = false;
  const s = (text || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQ) {
      if (ch === '"' && s[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else {
      if (ch === '"') inQ = true;
      else if (ch === ",") { row.push(cur); cur = ""; }
      else if (ch === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else cur += ch;
    }
  }
  if (cur.length > 0 || row.length > 0) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export function auditTable(rows) {
  const issues = [];
  for (let r = 1; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const val = (rows[r][c] || "").trim();
      const col = (rows[0]?.[c] || `Col${c + 1}`).trim();
      if (/^0\d+$/.test(val)) {
        issues.push({ row: r + 1, col, value: val, risk: "LEADING_ZERO_STRIP", excelDamage: val.replace(/^0+/, "") || "0" });
      } else if (/^\d{16,}$/.test(val)) {
        issues.push({ row: r + 1, col, value: val, risk: "LONG_ID_PRECISION_LOSS", excelDamage: `${val.slice(0, 1)}.${val.slice(1, 5)}E+${val.length - 1}` });
      } else if (/^\d+[eE]\d+$/.test(val)) {
        issues.push({ row: r + 1, col, value: val, risk: "SCIENTIFIC_NOTATION_CORRUPTION", excelDamage: String(Number(val)) });
      } else if (/^[=+\-@]/.test(val)) {
        issues.push({ row: r + 1, col, value: val, risk: "CSV_FORMULA_INJECTION", excelDamage: "Executes formula in Excel" });
      }
    }
  }
  return { rowCount: Math.max(0, rows.length - 1), colCount: rows[0]?.length || 0, issueCount: issues.length, issues };
}

export function toRagMarkdown(rows, format = "markdown") {
  if (!rows.length) return "";
  if (format === "claude_xml") {
    const esc = (v) => String(v || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const headers = rows[0].map((h) => h.trim());
    const body = rows.slice(1).map((r) => {
      const cells = headers.map((h, i) => `    <cell col="${esc(h)}">${esc(r[i] ?? "")}</cell>`).join("\n");
      return `  <row>\n${cells}\n  </row>`;
    }).join("\n");
    return `<table_data rows="${rows.length - 1}">\n${body}\n</table_data>`;
  }
  const escMd = (v) => String(v || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
  const hdr = `| ${rows[0].map(escMd).join(" | ")} |`;
  const sep = `| ${rows[0].map(() => "---").join(" | ")} |`;
  const body = rows.slice(1).map((r) => `| ${rows[0].map((_, i) => escMd(r[i] ?? "")).join(" | ")} |`).join("\n");
  return `${hdr}\n${sep}\n${body}`;
}

const TOOLS = [
  {
    name: "audit_csv_table",
    description: "Audit CSV text for Excel corruption risks: leading-zero SKUs (00127), 16+ digit order IDs, scientific notation traps (1E04), and CSV formula injection.",
    inputSchema: {
      type: "object",
      properties: { csv_text: { type: "string", description: "Raw CSV content" } },
      required: ["csv_text"],
    },
  },
  {
    name: "convert_table_to_rag_markdown",
    description: "Convert CSV text into lossless LLM-ready Markdown or XML-escaped Claude <table_data>.",
    inputSchema: {
      type: "object",
      properties: {
        csv_text: { type: "string", description: "Raw CSV content" },
        format: { type: "string", enum: ["markdown", "claude_xml"], default: "markdown" },
      },
      required: ["csv_text"],
    },
  },
];

function handleRequest(req) {
  const { id, method, params } = req;
  if (method === "initialize") {
    return {
      jsonrpc: "2.0", id,
      result: { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "sheetguard-studio", version: "1.0.0" } },
    };
  }
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  }
  if (method === "tools/call") {
    const { name, arguments: args = {} } = params || {};
    const rows = parseCsv(args.csv_text || "");
    if (name === "audit_csv_table") {
      const report = auditTable(rows);
      return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(report, null, 2) }] } };
    }
    if (name === "convert_table_to_rag_markdown") {
      const out = toRagMarkdown(rows, args.format || "markdown");
      return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: out }] } };
    }
    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } };
  }
  if (id !== undefined) return { jsonrpc: "2.0", id, result: {} };
  return null;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const resp = handleRequest(JSON.parse(trimmed));
      if (resp) process.stdout.write(JSON.stringify(resp) + "\n");
    } catch (e) {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: e.message } }) + "\n");
    }
  });
}
