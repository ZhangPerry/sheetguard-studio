# SheetGuard Studio

**100% Browser-Local Excel/CSV SKU Shield & AI-RAG Lossless Table Converter + Lightweight MCP Server**

> Stop Excel from silently destroying leading-zero SKUs (`00127` → `127`), turning 18-digit order IDs into `4.829E+17`, corrupting `1E04` warehouse codes into `10000`, or executing CSV formula injection.

## Instant 3-Second Browser Workbench (Zero Upload)
👉 **Live Demo:** https://zhangperry.github.io/sheetguard-studio/

- **Zero Server / Zero Privacy Risk**: Everything executes strictly inside your browser tab. Your spreadsheets never leave your machine.
- **Instant Excel Hazard Audit**: Flags leading-zero SKUs, 16+ digit long IDs, scientific notation traps (`1E04`), and `=HYPERLINK` formula injections.
- **String-Locked `.xlsx` Export**: Generates pure OOXML `.xlsx` with `t="inlineStr"` cells so Microsoft Excel opens your file without stripping a single leading zero.
- **LLM / RAG Ready**: One-click conversion to clean Markdown tables, XML-escaped Claude `<table_data>`, and typed JSON.

## Lightweight MCP Server (Claude Code / Cursor)
Zero external npm dependencies (pure Node.js):

```json
{
  "mcpServers": {
    "sheetguard": {
      "command": "node",
      "args": ["/path/to/sheetguard-studio/mcp/server.mjs"]
    }
  }
}
```

Tools exposed:
- `audit_csv_table` — Audit any CSV payload for Excel data-corruption hazards.
- `convert_table_to_rag_markdown` — Convert CSV into lossless Markdown or XML-escaped Claude `<table_data>`.

### MCP Directory & Online Testing
Browse MCP server tools, inspect quality scores, and test servers online via [Glama MCP Servers](https://glama.ai/mcp/servers) and [MCP Inspector](https://glama.ai/mcp/inspector).

## Run Tests
```bash
npm test
```

## Pro Tools & Custom Automation
- **TableCraft Pro ($12 one-time lifetime license, no subscription)** — Capture multi-table web pages straight to leading-zero-safe `.xlsx`: https://payhip.com/b/Nbr4G
- **SaaS Pricing & Tier Change Monitor (Apify Pay-Per-Event)** — Automated structured monitoring & webhook diff alerts for public SaaS `/pricing` pages: https://apify.com/huanxi12301/saas-pricing-change-monitor
- **Custom Python / Excel / n8n Automation & Vibe-Coding Rescue** — Book a fixed-scope 24h sprint by PerryZ Studio: https://www.fiverr.com/perryzhang6006

## License
MIT
