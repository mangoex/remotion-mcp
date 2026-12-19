import React from "react";
import { Composition, registerRoot } from "remotion";
import { Bots2meReel } from "./Bots2meReel.jsx";

const RemotionRoot = () => {
  return (
    <Composition
      id="Bots2meReel"
      component={Bots2meReel}
      durationInFrames={450}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{
        brand: "BOTS2ME",
        hook: "¿Pierdes ventas por tardar en responder?",
        points: [
          "Tu bot atiende en segundos 24/7",
          "Negocia comisiones claras por empresa",
          "Cierra tratos desde tu propio subdominio",
        ],
        cta: "Comenta BOT o visita bots2.me",
        primaryColor: "#0F172A",
        textColor: "#F8FAFC",
        accentColor: "#10B981",
      }}
    />
  );
};

registerRoot(RemotionRoot);
