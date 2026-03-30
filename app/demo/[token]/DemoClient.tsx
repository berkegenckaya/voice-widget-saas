"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Phone } from "lucide-react";

const VoicePopup = dynamic(() => import("@/components/VoicePopup"), {
  ssr: false,
});

export default function DemoClient({
  token,
  cfg,
}: {
  token: string;
  cfg: any;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const bg = cfg.screenshot_url as string;
  const systemPrompt = (
    typeof cfg.prompt === "string" ? cfg.prompt : cfg.prompt?.system_prompt
  ) as string;

  console.log("[DemoClient] Config:", cfg);
  console.log("[DemoClient] Resolved System Prompt:", systemPrompt);

  const primaryColor = (cfg.primary_color || "#6366f1") as string;
  const widgetTitle = "cVoAI Assistant";
  const theme = "light";
  const voice = (cfg.voice || "coral") as string;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black">
      {/* Background Image */}
      {bg && (
        <img
          src={bg}
          alt="Website preview"
          className="absolute inset-0 w-full h-full lg:object-contain object-cover"
        />
      )}

      {/* Overlay for better contrast */}
      <div className="absolute inset-0 bg-black/10 pointer-events-none" />

      {/* Top Banner */}
      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50">
        <div className="bg-black/80 backdrop-blur-md text-white px-5 py-2.5 rounded-full text-sm font-semibold shadow-2xl flex items-center gap-3 border border-white/10">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          Live Demo Preview
        </div>
      </div>

      {/* Widget Integration */}
      {/* The VoicePopup component handles its own fixed positioning (bottom-6 right-6) */}
      <VoicePopup
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        demoToken={token}
        systemPrompt={systemPrompt}
        primaryColor={primaryColor}
        widgetTitle={widgetTitle}
        theme={theme}
        voice={voice}
      />

      {/* Trigger Button - Fixed to the same corner to line up */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-2xl hover:scale-110 transition-all duration-300 flex items-center justify-center z-40 group"
          style={{ backgroundColor: primaryColor }}
          aria-label="Open voice assistant"
        >
          <Phone className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
        </button>
      )}
    </div>
  );
}
