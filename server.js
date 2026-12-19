import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RENDERS_DIR = "/data/renders";
fs.mkdirSync(RENDERS_DIR, { recursive: true });

let cachedBundleLocation = null;

async function getBundleLocation() {
  if (!cachedBundleLocation) {
    cachedBundleLocation = await bundle({
      entryPoint: path.join(__dirname, "src", "index.jsx"),
    });
  }
  return cachedBundleLocation;
}

const server = new McpServer({
  name: "RemotionMCP",
  version: "1.1.0",
});

server.tool(
  "remotion_health",
  "Verifica que el servidor Remotion MCP y Chromium estén listos para renderizar.",
  {},
  async () => {
    const chromePath = process.env.REMOTION_CHROME_EXECUTABLE_PATH || "/usr/bin/chromium";
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            status: "ok",
            chrome_path: chromePath,
            chrome_available: fs.existsSync(chromePath),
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

server.tool(
  "remotion_render_reel",
  "Renderiza un Reel vertical 9:16 (1080x1920) con la plantilla de marca en Remotion y lo guarda como MP4 en /data/renders.",
  {
    output_name: z.string().describe("Nombre del archivo sin extensión, ej. bots2me_prueba_01"),
    brand: z.string().optional().default("BOTS2ME"),
    hook: z.string().describe("Frase de apertura (0-3 segundos)"),
    points: z.array(z.string()).min(1).max(5).describe("Lista de 1 a 5 puntos cortos del desarrollo"),
    cta: z.string().describe("Llamado a la acción final"),
    duration_seconds: z.number().min(10).max(60).optional().default(15),
    primary_color: z.string().optional().default("#0F172A"),
    text_color: z.string().optional().default("#F8FAFC"),
    accent_color: z.string().optional().default("#10B981"),
  },
  async ({ output_name, brand, hook, points, cta, duration_seconds, primary_color, text_color, accent_color }) => {
    const safeName = output_name.replace(/[^a-zA-Z0-9_-]/g, "_");
    const outputLocation = path.join(RENDERS_DIR, `${safeName}.mp4`);
    const bundleLocation = await getBundleLocation();

    const inputProps = {
      brand,
      hook,
      points,
      cta,
      primaryColor: primary_color,
      textColor: text_color,
      accentColor: accent_color,
    };

    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: "Bots2meReel",
      inputProps,
      browserExecutable: process.env.REMOTION_CHROME_EXECUTABLE_PATH || "/usr/bin/chromium",
    });

    await renderMedia({
      composition: {
        ...composition,
        durationInFrames: Math.round(duration_seconds * 30),
      },
      serveUrl: bundleLocation,
      codec: "h264",
      outputLocation,
      inputProps,
      browserExecutable: process.env.REMOTION_CHROME_EXECUTABLE_PATH || "/usr/bin/chromium",
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            status: "rendered",
            file: `${safeName}.mp4`,
            path: outputLocation,
            duration_seconds,
          }),
        },
      ],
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
  console.log(`RemotionMCP v1.1 escuchando en http://0.0.0.0:${PORT}/mcp`);
});
