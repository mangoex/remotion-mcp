import React from "react";
import {
  AbsoluteFill,
  Audio,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";

function parseVtt(vttText) {
  if (!vttText || typeof vttText !== "string") return [];
  const blocks = vttText.replace(/\r\n/g, "\n").split(/\n\n+/);
  const cues = [];

  const toSeconds = (t) => {
    const parts = t.trim().replace(",", ".").split(":");
    if (parts.length === 3) {
      return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
    }
    if (parts.length === 2) {
      return Number(parts[0]) * 60 + Number(parts[1]);
    }
    return 0;
  };

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const timeLineIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeLineIdx === -1) continue;
    const [startRaw, endRaw] = lines[timeLineIdx].split("-->");
    const text = lines.slice(timeLineIdx + 1).join(" ").trim();
    if (!text) continue;
    cues.push({
      start: toSeconds(startRaw),
      end: toSeconds(endRaw.split(" ")[0]),
      text,
    });
  }
  return cues;
}

export const Bots2meReel = ({
  brand = "BOTS2ME",
  hook = "¿Pierdes ventas por tardar en responder?",
  points = [
    "Tu bot atiende en segundos 24/7",
    "Negocia comisiones claras por empresa",
    "Cierra tratos desde tu propio subdominio",
  ],
  cta = "Comenta BOT o visita bots2.me",
  primaryColor = "#0F172A",
  textColor = "#F8FAFC",
  accentColor = "#10B981",
  audioUrl = "",
  subtitlesVtt = "",
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const currentSec = frame / fps;
  const totalSec = durationInFrames / fps;
  const hookEnd = 3.5 * fps;
  const ctaStart = Math.max(hookEnd + fps * 2, (totalSec - 4.5) * fps);

  const isHook = frame < hookEnd;
  const isCta = frame >= ctaStart;

  const progress = interpolate(frame, [0, durationInFrames], [0, 100], {
    extrapolateRight: "clamp",
  });

  const cues = parseVtt(subtitlesVtt);
  const activeCue = cues.find((c) => currentSec >= c.start && currentSec <= c.end);

  const bgShiftX = interpolate(frame, [0, durationInFrames], [-80, 80]);
  const bgShiftY = interpolate(frame, [0, durationInFrames], [60, -60]);
  const gridOffset = (frame * 0.8) % 64;
  const pulse = 1 + Math.sin(frame / 10) * 0.04;
  const glowOpacity = 0.28 + Math.sin(frame / 18) * 0.08;

  const bodyFrame = Math.max(0, frame - hookEnd);
  const bodyDuration = Math.max(1, ctaStart - hookEnd);
  const segmentDuration = bodyDuration / points.length;
  const pointIndex = Math.min(
    points.length - 1,
    Math.floor(bodyFrame / segmentDuration)
  );
  const localPointFrame = bodyFrame - pointIndex * segmentDuration;
  const pointProgress = interpolate(
    localPointFrame,
    [0, segmentDuration],
    [0, 100],
    { extrapolateRight: "clamp" }
  );

  const sceneFrame = isHook ? frame : isCta ? frame - ctaStart : localPointFrame;
  const enter = spring({
    frame: sceneFrame,
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.8 },
  });
  const translateY = interpolate(enter, [0, 1], [60, 0]);
  const scale = interpolate(enter, [0, 1], [0.92, 1]);
  const opacity = interpolate(enter, [0, 0.6], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: primaryColor,
        color: textColor,
        fontFamily: "Liberation Sans, Inter, system-ui, sans-serif",
        overflow: "hidden",
      }}
    >
      {audioUrl ? <Audio src={audioUrl} /> : null}

      {/* Cuadrícula en movimiento */}
      <div
        style={{
          position: "absolute",
          inset: -64,
          backgroundImage:
            "linear-gradient(to right, rgba(248,250,252,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(248,250,252,0.04) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          transform: `translate(${gridOffset}px, ${gridOffset}px)`,
        }}
      />

      {/* Orbe superior esmeralda */}
      <div
        style={{
          position: "absolute",
          top: -220 + bgShiftY,
          right: -180 + bgShiftX,
          width: 780,
          height: 780,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${accentColor} 0%, transparent 65%)`,
          opacity: glowOpacity,
          filter: "blur(60px)",
        }}
      />

      {/* Orbe inferior azulado */}
      <div
        style={{
          position: "absolute",
          bottom: -260 - bgShiftY,
          left: -200 - bgShiftX,
          width: 820,
          height: 820,
          borderRadius: "50%",
          background: "radial-gradient(circle, #38BDF8 0%, transparent 65%)",
          opacity: 0.16,
          filter: "blur(70px)",
        }}
      />

      {/* Contenedor principal */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "88px 68px 72px 68px",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              backgroundColor: "rgba(248, 250, 252, 0.07)",
              border: "1px solid rgba(248, 250, 252, 0.14)",
              padding: "16px 28px",
              borderRadius: 999,
            }}
          >
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: "50%",
                backgroundColor: accentColor,
                boxShadow: `0 0 18px ${accentColor}`,
                transform: `scale(${pulse})`,
              }}
            />
            <span style={{ fontSize: 30, fontWeight: 800, letterSpacing: 3 }}>
              {brand}
            </span>
          </div>

          <div
            style={{
              fontSize: 24,
              fontWeight: 600,
              color: accentColor,
              letterSpacing: 1.5,
              textTransform: "uppercase",
              backgroundColor: "rgba(16, 185, 129, 0.12)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              padding: "12px 24px",
              borderRadius: 999,
            }}
          >
            {isHook ? "ALTO" : isCta ? "ACCIÓN" : `0${pointIndex + 1} / 0${points.length}`}
          </div>
        </div>

        {/* Escena central */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            transform: `translateY(${translateY}px) scale(${scale})`,
            opacity,
          }}
        >
          {isHook && (
            <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: accentColor,
                  letterSpacing: 4,
                  textTransform: "uppercase",
                }}
              >
                Ventas automatizadas con IA
              </div>
              <div
                style={{
                  fontSize: 80,
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: -1.5,
                }}
              >
                {hook}
              </div>
              <div
                style={{
                  width: 160,
                  height: 10,
                  borderRadius: 99,
                  backgroundColor: accentColor,
                  boxShadow: `0 0 24px ${accentColor}`,
                  marginTop: 12,
                }}
              />
            </div>
          )}

          {!isHook && !isCta && (
            <div
              style={{
                backgroundColor: "rgba(15, 23, 42, 0.72)",
                border: "1.5px solid rgba(248, 250, 252, 0.16)",
                borderRadius: 36,
                padding: 58,
                boxShadow: "0 32px 80px rgba(0, 0, 0, 0.45)",
                display: "flex",
                flexDirection: "column",
                gap: 32,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 14,
                    backgroundColor: "rgba(16, 185, 129, 0.15)",
                    border: `1px solid ${accentColor}`,
                    borderRadius: 16,
                    padding: "12px 24px",
                  }}
                >
                  <span style={{ fontSize: 30, fontWeight: 800, color: accentColor }}>
                    PASO {pointIndex + 1}
                  </span>
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      style={{
                        width: 8,
                        borderRadius: 99,
                        backgroundColor: accentColor,
                        height: 18 + Math.abs(Math.sin(frame / 6 + i)) * 28,
                        opacity: 0.85,
                      }}
                    />
                  ))}
                </div>
              </div>

              <div
                style={{
                  fontSize: 62,
                  fontWeight: 800,
                  lineHeight: 1.16,
                  letterSpacing: -0.8,
                }}
              >
                {points[pointIndex]}
              </div>

              <div
                style={{
                  width: "100%",
                  height: 8,
                  backgroundColor: "rgba(248, 250, 252, 0.12)",
                  borderRadius: 99,
                  overflow: "hidden",
                  marginTop: 8,
                }}
              >
                <div
                  style={{
                    width: `${pointProgress}%`,
                    height: "100%",
                    backgroundColor: accentColor,
                  }}
                />
              </div>
            </div>
          )}

          {isCta && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                gap: 36,
                backgroundColor: "rgba(248, 250, 252, 0.06)",
                border: "1.5px solid rgba(16, 185, 129, 0.45)",
                borderRadius: 40,
                padding: "68px 52px",
                boxShadow: "0 30px 90px rgba(0, 0, 0, 0.45)",
              }}
            >
              <div
                style={{
                  fontSize: 30,
                  fontWeight: 700,
                  color: accentColor,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                }}
              >
                Actívalo hoy
              </div>
              <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.12 }}>
                ¿Listo para vender en automático?
              </div>
              <div
                style={{
                  marginTop: 12,
                  backgroundColor: accentColor,
                  color: primaryColor,
                  padding: "30px 56px",
                  borderRadius: 28,
                  fontSize: 48,
                  fontWeight: 900,
                  boxShadow: "0 18px 50px rgba(16, 185, 129, 0.45)",
                  transform: `scale(${pulse})`,
                }}
              >
                {cta}
              </div>
            </div>
          )}
        </div>

        {/* Subtítulos dinámicos sincronizados (VTT) */}
        <div
          style={{
            minHeight: 140,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 24,
          }}
        >
          {activeCue ? (
            <div
              style={{
                backgroundColor: "rgba(15, 23, 42, 0.88)",
                border: `1.5px solid rgba(16, 185, 129, 0.55)`,
                borderRadius: 22,
                padding: "18px 34px",
                fontSize: 38,
                fontWeight: 800,
                textAlign: "center",
                lineHeight: 1.25,
                boxShadow: "0 14px 36px rgba(0, 0, 0, 0.45)",
              }}
            >
              {activeCue.text}
            </div>
          ) : null}
        </div>

        {/* Footer + Barra de progreso */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 24,
              color: "rgba(248, 250, 252, 0.6)",
              fontWeight: 600,
            }}
          >
            <span>{brand}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div
            style={{
              width: "100%",
              height: 12,
              backgroundColor: "rgba(248, 250, 252, 0.14)",
              borderRadius: 99,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${progress}%`,
                height: "100%",
                backgroundColor: accentColor,
                boxShadow: `0 0 20px ${accentColor}`,
              }}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};