import express from "express";
import fs from "fs";
import path from "path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const RENDERS_DIR = "/data/renders";
fs.mkdirSync(RENDERS_DIR, { recursive: true });

const server = new McpServer({
  name: "RemotionMCP",
  version: "1.0.0",
});

server.tool(
  "remotion_health",
  "Verifica que el servidor Remotion MCP y Chromium estén listos para renderizar.",
  {},
  async () => {
    const chromePath = process.env.REMOTION_CHROME_EXECUTABLE_PATH || "/usr/bin/chromium";
    const chromeExists = fs.existsSync(chromePath);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            status: "ok",
            chrome_path: chromePath,
            chrome_available: chromeExists,
            renders_dir: RENDERS_DIR,
          }),
        },
      ],
    };
  }
);

server.tool(
  "remotion_list_renders",
  "Lista los videos renderizados en /data/renders.",
  {},
  async () => {
    const files = fs.readdirSync(RENDERS_DIR).filter((f) => !f.startsWith("."));
    return {
      content: [{ type: "text", text: JSON.stringify({ files }) }],
    };
  }
);

const app = express();
app.use(express.json());

app.post("/mcp", async (req, res) => {
  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    res.on("close", () => transport.close());
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("MCP error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: String(err) });
    }
  }
});

app.get("/health", (_req, res) => res.json({ ok: true }));

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, "0.0.0.0", () => {
  console.log(`RemotionMCP escuchando en http://0.0.0.0:${PORT}/mcp`);
});
