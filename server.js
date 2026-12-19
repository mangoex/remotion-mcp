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
const PUBLIC_URL = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
fs.mkdirSync(RENDERS_DIR, { recursive: true });

function buildFileUrl(fileName) {
  const relative = `/renders/${fileName}`;
  return PUBLIC_URL ? `${PUBLIC_URL}${relative}` : relative;
}

let cachedBundleLocation = null;
const jobs = new Map();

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
  version: "1.5.0",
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
            public_url_configured: Boolean(PUBLIC_URL),
            active_jobs: [...jobs.values()].filter((j) => j.status === "processing").length,
          }),
        },
      ],
    };
  }
);

server.tool(
  "remotion_list_renders",
  "Lista los videos renderizados en /data/renders con su URL de descarga.",
  {},
  async () => {
    const files = fs.readdirSync(RENDERS_DIR).filter((f) => !f.startsWith("."));
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            files,
            urls: files.map((f) => buildFileUrl(f)),
          }),
        },
      ],
    };
  }
);

server.tool(
  "remotion_job_status",
  "Consulta el estado de un renderizado en segundo plano por job_id.",
  {
    job_id: z.string().describe("ID devuelto por remotion_render_reel"),
  },
  async ({ job_id }) => {
    const job = jobs.get(job_id);
    if (!job) {
      return {
        content: [{ type: "text", text: JSON.stringify({ status: "not_found", job_id }) }],
      };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(job) }],
    };
  }
);

server.tool(
  "remotion_render_reel",
  "Inicia en segundo plano el renderizado de un Reel vertical 9:16 (1080x1920) con audio y subtítulos VTT opcionales, y devuelve un job_id de inmediato.",
  {
    output_name: z.string().describe("Nombre del archivo sin extensión, ej. bots2me_reel_01"),
    brand: z.string().optional().default("BOTS2ME"),
    hook: z.string().describe("Frase de apertura (0-3 segundos)"),
    points: z.array(z.string()).min(1).max(5).describe("Lista de 1 a 5 puntos cortos del desarrollo"),
    cta: z.string().describe("Llamado a la acción final"),
    duration_seconds: z.number().min(10).max(90).optional().default(30),
    primary_color: z.string().optional().default("#0F172A"),
    text_color: z.string().optional().default("#F8FAFC"),
    accent_color: z.string().optional().default("#10B981"),
    audio_url: z.string().optional().default("").describe("URL pública del MP3 de voz para incrustar en el video"),
    subtitles_vtt: z.string().optional().default("").describe("Contenido completo del archivo .vtt para subtítulos dinámicos"),
  },
  async ({
    output_name,
    brand,
    hook,
    points,
    cta,
    duration_seconds,
    primary_color,
    text_color,
    accent_color,
    audio_url,
    subtitles_vtt,
  }) => {
    const safeName = output_name.replace(/[^a-zA-Z0-9_-]/g, "_");
    const fileName = `${safeName}.mp4`;
    const fileUrl = buildFileUrl(fileName);
    const outputLocation = path.join(RENDERS_DIR, fileName);
    const jobId = `${safeName}_${Date.now()}`;

    jobs.set(jobId, {
      job_id: jobId,
      file: fileName,
      url: fileUrl,
      status: "processing",
      has_audio: Boolean(audio_url),
      has_subtitles: Boolean(subtitles_vtt),
      started_at: new Date().toISOString(),
    });

    (async () => {
      try {
        const bundleLocation = await getBundleLocation();
        const inputProps = {
          brand,
          hook,
          points,
          cta,
          primaryColor: primary_color,
          textColor: text_color,
          accentColor: accent_color,
          audioUrl: audio_url,
          subtitlesVtt: subtitles_vtt,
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

        jobs.set(jobId, {
          ...jobs.get(jobId),
          status: "completed",
          path: outputLocation,
          url: fileUrl,
          finished_at: new Date().toISOString(),
        });
      } catch (err) {
        console.error("Render error:", err);
        jobs.set(jobId, {
          ...jobs.get(jobId),
          status: "failed",
          error: String(err),
          finished_at: new Date().toISOString(),
        });
      }
    })();

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            status: "processing",
            job_id: jobId,
            file: fileName,
            url: fileUrl,
            has_audio: Boolean(audio_url),
            has_subtitles: Boolean(subtitles_vtt),
            message: "Render iniciado en segundo plano. Usa remotion_job_status o remotion_list_renders para verificar.",
          }),
        },
      ],
    };
  }
);

const app = express();
app.use(express.json({ limit: "10mb" }));
app.use("/renders", express.static(RENDERS_DIR));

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
  console.log(`RemotionMCP v1.5 (audio + VTT) escuchando en http://0.0.0.0:${PORT}/mcp`);
});