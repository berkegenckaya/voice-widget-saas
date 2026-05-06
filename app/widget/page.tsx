"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Phone, Bot } from "lucide-react";
import { useState, useEffect, Suspense } from "react";

// Dynamically import VoicePopup with ssr: false for better performance
const VoicePopup = dynamic(() => import("@/components/VoicePopup"), {
  ssr: false,
});

function WidgetContent() {
  const params = useSearchParams();
  const apiKey = params.get("key");
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState<any>(null);

  // Fetch full config on mount to avoid redundant calls in children
  useEffect(() => {
    if (!apiKey) return;

    fetch(`/api/validate?key=${apiKey}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.valid) {
          setConfig(data);
        }
      })
      .catch((err) => console.error("Config fetch error:", err));
  }, [apiKey]);

  // Parent window'a boyut bilgisini gönder
  useEffect(() => {
    window.parent.postMessage({ type: "widget-resize", isOpen }, "*");
  }, [isOpen]);

  // iframe içindeki html/body arka planını transparan yap
  useEffect(() => {
    document.documentElement.style.setProperty(
      "background",
      "transparent",
      "important",
    );
    document.body.style.setProperty("background", "transparent", "important");
    document.body.style.margin = "0";
    document.body.classList.remove("bg-background");

    return () => {
      document.documentElement.style.removeProperty("background");
      document.body.style.removeProperty("background");
      document.body.style.margin = "";
      document.body.classList.add("bg-background");
    };
  }, []);

  // Don't render until config is checked, but handle missing key
  if (!apiKey) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-500 font-sans">
        [Voice Widget] API key missing. ?key=YOUR_KEY
      </div>
    );
  }

  // Still show nothing while fetching, OR show a loader
  if (!config) return null;

  return (
    <>
      <style jsx global>{`
        html,
        body {
          background: transparent !important;
          background-color: transparent !important;
        }
      `}</style>

      {/* Container covering the iframe area */}
      <div
        style={{
          width: "100vw",
          height: "100vh",
          background: "transparent",
          pointerEvents: "none",
          position: "relative",
        }}
      >
        {/* Interactive area */}
        <div style={{ pointerEvents: "auto" }}>
          <VoicePopup
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            apiKey={apiKey}
            primaryColor={config.primaryColor}
            systemPrompt={config.systemPrompt}
            greetingPrompt={config.greetingPrompt}
            widgetTitle={config.widgetTitle}
            widgetIconUrl={config.widgetIconUrl}
            theme={config.theme}
            model={config.model}
            voice={config.voice}
          />

          {!isOpen && (
            <div className="w-full h-full bg-transparent flex items-center justify-center">
              <button
                onClick={() => setIsOpen(true)}
                className="w-14 h-14 border border-black/10 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group"
                style={{ backgroundColor: config.primaryColor || "#000000" }}
                aria-label="Open voice assistant"
              >
                {config.buttonIcon === "robot" ? (
                  <Bot className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
                ) : (
                  <Phone className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function WidgetPage() {
  return (
    <Suspense fallback={null}>
      <WidgetContent />
    </Suspense>
  );
}
