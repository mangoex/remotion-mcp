import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";

export const Bots2meReel = ({
  brand = "BOTS2ME",
  hook = "¿Pierdes ventas por tardar en responder?",
  points = [
    "Tu bot atiende en segundos 24/7",
    "Negocia comisiones claras por empresa",
    "Cierra tratos desde tu propio subdominio"
  ],
  cta = "Comenta BOT o visita bots2.me",
  primaryColor = "#0F172A",
  textColor = "#F8FAFC",
  accentColor = "#10B981",
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const totalSec = durationInFrames / fps;
  const hookEnd = 3 * fps;
  const ctaStart = Math.max(hookEnd + fps, (totalSec - 4) * fps);

  const isHook = frame < hookEnd;
  const isCta = frame >= ctaStart;

  const progress = interpolate(frame, [0, durationInFrames], [0, 100], {
    extrapolateRight: "clamp",
  });

  const fadeIn = spring({ frame: frame % (fps * 3), fps, config: { damping: 16 } });

  const bodyFrame = Math.max(0, frame - hookEnd);
  const bodyDuration = Math.max(1, ctaStart - hookEnd);
  const pointIndex = Math.min(
    points.length - 1,
    Math.floor((bodyFrame / bodyDuration) * points.length)
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: primaryColor,
        color: textColor,
        fontFamily: "Liberation Sans, Inter, Arial, sans-serif",
        padding: 72,
        justifyContent: "space-between",
      }}
    >
      {/* Header marca */}
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            width: 18,
            height: 18,
            borderRadius: 99,
            backgroundColor: accentColor,
          }}
        />
        <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: 2 }}>
          {brand}
        </span>
      </div>

      {/* Contenido principal */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          transform: `translateY(${(1 - fadeIn) * 30}px)`,
          opacity: fadeIn,
        }}
      >
        {isHook && (
          <div style={{ fontSize: 74, fontWeight: 800, lineHeight: 1.12 }}>
            {hook}
          </div>
        )}

        {!isHook && !isCta && (
          <div
            style={{
              backgroundColor: "rgba(248, 250, 252, 0.08)",
              borderLeft: `10px solid ${accentColor}`,
              borderRadius: 24,
              padding: 48,
            }}
          >
            <div
              style={{
                fontSize: 32,
                color: accentColor,
                fontWeight: 700,
                marginBottom: 20,
              }}
            >
              PASO {pointIndex + 1} DE {points.length}
            </div>
            <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.2 }}>
              {points[pointIndex]}
            </div>
          </div>
        )}

        {isCta && (
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                display: "inline-block",
                backgroundColor: accentColor,
                color: primaryColor,
                padding: "28px 52px",
                borderRadius: 24,
                fontSize: 52,
                fontWeight: 800,
              }}
            >
              {cta}
            </div>
          </div>
        )}
      </div>

      {/* Barra de progreso */}
      <div
        style={{
          width: "100%",
          height: 12,
          backgroundColor: "rgba(248, 250, 252, 0.18)",
          borderRadius: 99,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: "100%",
            backgroundColor: accentColor,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
