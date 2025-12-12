"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Mic, X, Zap } from "lucide-react";

// ---------- Audio RMS & VAD Hook ----------
function useAudioVAD(
  stream: MediaStream | null,
  options: { threshold: number; hangover: number } = { threshold: 0.02, hangover: 800 }
) {
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataRef = useRef<Uint8Array | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastSpeechRef = useRef<number>(0);

  const [rms, setRms] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (!stream) {
      setRms(0);
      setIsSpeaking(false);
      return;
    }

    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.85;
    src.connect(analyser);

    analyserRef.current = analyser;
    dataRef.current = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (!analyserRef.current || !dataRef.current) return;
    analyserRef.current.getByteTimeDomainData(dataRef.current as any);
      
      let sum = 0;
      for (let i = 0; i < dataRef.current.length; i++) {
        const v = (dataRef.current[i] - 128) / 128;
        sum += v * v;
      }
      const val = Math.sqrt(sum / dataRef.current.length);
      setRms(val);

      const now = Date.now();
      if (val > options.threshold) {
        lastSpeechRef.current = now;
        setIsSpeaking(true);
      } else {
        if (now - lastSpeechRef.current > options.hangover) {
          setIsSpeaking(false);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      ctx.close();
    };
  }, [stream, options.threshold, options.hangover]);

  return { rms, isSpeaking };
}

// ---------- Logo that "talks" ----------
function TalkingLogo({ rms, color, status }: { rms: number; color: string; status: string }) {
  const power = Math.min(Math.max((rms - 0.01) * 3.5, 0), 1);
  const scale = 1 + power * 0.2;
  const glow = power * 20;

  return (
    <div
      className="grid place-items-center rounded-full border border-border relative"
      style={{
        width: 60,
        height: 60,
        transform: `scale(${scale})`,
        transition: "transform 60ms linear",
        boxShadow: `0 0 ${glow}px ${color}66`,
        backgroundColor: `${color}33`,
      }}
    >
      <Mic className="h-6 w-6" style={{ color: color }} />
      {status === "thinking" && (
        <div className="absolute inset-0 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: `${color}88` }} />
      )}
    </div>
  );
}

// ---------- Popup Component ----------
interface VoicePopupProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey?: string | null;
  primaryColor?: string;
  systemPrompt?: string;
}

type PipelineStatus = "idle" | "listening" | "transcribing" | "thinking" | "speaking";

export default function VoicePopup({ 
  isOpen, 
  onClose, 
  apiKey,
  primaryColor: initialColor,
  systemPrompt: initialPrompt
}: VoicePopupProps) {
  const [status, setStatus] = useState<PipelineStatus>("idle");
  const [micStream, setMicStream] = useState<MediaStream | null>(null);
  const [subtitle, setSubtitle] = useState("");
  const [isRealtime, setIsRealtime] = useState(false); // Toggle for future Realtime Mode
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [config, setConfig] = useState({
    primaryColor: initialColor || '#000000',
    systemPrompt: initialPrompt || 'You are a helpful AI assistant.'
  });

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioQueueRef = useRef<string[]>([]); // URLs of TTS chunks
  const isPlayingRef = useRef(false);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const chatHistoryRef = useRef<{ role: string; content: string }[]>([]);

  // Validate API Key
  useEffect(() => {
    if (!apiKey) {
      setIsValid(false);
      setErrorMsg("No API Key provided");
      return;
    }
    async function validate() {
      try {
        setErrorMsg(null);
        const cleanKey = apiKey?.trim();
        if (!cleanKey) { setIsValid(false); setErrorMsg("Empty API Key"); return; }
        
        // Mock validation for test key
        if (cleanKey === '123') {
           setIsValid(true);
           return;
        }

        const res = await fetch(`/api/validate?key=${encodeURIComponent(cleanKey)}`);
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        setIsValid(data.valid);
        if (data.valid) {
          setConfig({
            primaryColor: data.primaryColor || '#000000',
            systemPrompt: data.systemPrompt || 'You are a helpful AI assistant.'
          });
        } else {
          setErrorMsg(data.error || "Invalid Key");
        }
      } catch (e: any) {
        setIsValid(false);
        setErrorMsg(e.message);
      }
    }
    validate();
  }, [apiKey]);

  // VAD Hook
  const { rms, isSpeaking } = useAudioVAD(micStream);

  // VAD Logic Effect
  useEffect(() => {
    if (status === "idle" || status === "thinking" || status === "speaking") return;

    if (isSpeaking && status === "listening") {
      // Start Recording
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "inactive") {
        mediaRecorderRef.current.start();
        console.log("[VAD] Speech started, recording...");
      }
    } else if (!isSpeaking && status === "listening") {
      // Stop Recording if we were recording
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
        console.log("[VAD] Speech ended, stopping...");
        setStatus("transcribing");
      }
    }
  }, [isSpeaking, status]);

  // Initialize Mic & Recorder
  async function startSession() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStream(stream);
      
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        audioChunksRef.current = [];
        await processAudio(audioBlob);
      };

      setStatus("listening");
    } catch (e) {
      console.error("Mic error:", e);
      setErrorMsg("Microphone access denied");
    }
  }

  function stopSession() {
    if (micStream) {
      micStream.getTracks().forEach(t => t.stop());
      setMicStream(null);
    }
    setStatus("idle");
    setSubtitle("");
    chatHistoryRef.current = [];
  }

  // Pipeline: Transcribe -> Chat -> Speak
  async function processAudio(blob: Blob) {
    try {
      // 1. Transcribe
      const formData = new FormData();
      formData.append("file", blob, "audio.webm");
      
      const transRes = await fetch("/api/transcribe", { method: "POST", body: formData });
      const transData = await transRes.json();
      const userText = transData.text?.trim();

      if (!userText) {
        setStatus("listening"); // False alarm
        return;
      }

      setSubtitle(`You: ${userText}`);
      chatHistoryRef.current.push({ role: "user", content: userText });
      setStatus("thinking");

      // 2. Chat (Stream)
      const chatRes = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chatHistoryRef.current.slice(-6), // Context window
          systemPrompt: config.systemPrompt
        })
      });

      if (!chatRes.body) throw new Error("No chat body");
      const reader = chatRes.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";
      let buffer = "";

      setStatus("speaking"); // Start speaking state early

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        assistantText += chunk;
        buffer += chunk;

        // Split by sentence for TTS
        const sentences = buffer.match(/[^.!?]+[.!?]+/g);
        if (sentences) {
          for (const sentence of sentences) {
             await queueTTS(sentence);
             buffer = buffer.replace(sentence, "");
          }
        }
      }
      // Process remaining buffer
      if (buffer.trim()) await queueTTS(buffer);

      chatHistoryRef.current.push({ role: "assistant", content: assistantText });
      setSubtitle(assistantText);

    } catch (e) {
      console.error("Pipeline error:", e);
      setStatus("listening");
    }
  }

  async function queueTTS(text: string) {
    try {
      const res = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      audioQueueRef.current.push(url);
      playNext();
    } catch (e) {
      console.error("TTS error:", e);
    }
  }

  function playNext() {
    if (isPlayingRef.current || audioQueueRef.current.length === 0) return;
    
    isPlayingRef.current = true;
    const url = audioQueueRef.current.shift()!;
    const audio = new Audio(url);
    audioPlayerRef.current = audio;
    
    audio.onended = () => {
      isPlayingRef.current = false;
      URL.revokeObjectURL(url);
      if (audioQueueRef.current.length > 0) {
        playNext();
      } else {
        setStatus("listening"); // Turn done
      }
    };
    audio.play();
  }

  // Cleanup
  useEffect(() => {
    if (!isOpen) stopSession();
  }, [isOpen]);

  if (isValid === false) {
    if (isOpen) {
      return (
        <div className="fixed bottom-4 right-4 bg-red-500 text-white p-4 rounded-lg shadow-lg z-50">
          <div>Error: {errorMsg}</div>
          <button onClick={onClose} className="ml-2 underline mt-2">Close</button>
        </div>
      );
    }
    return null;
  }

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-transparent" onClick={onClose} />
      <div className="fixed z-50 w-full max-w-[500px] h-[80px] overflow-hidden rounded-3xl shadow-2xl bg-background">
        <div className="flex items-center gap-6 p-2">
          <div className="flex-shrink-0">
            <TalkingLogo rms={rms} color={config.primaryColor} status={status} />
          </div>
          
          <div className="flex-1 flex items-center justify-between gap-4">
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium text-foreground truncate">
                {status === "idle" ? "Voice Assistant" : 
                 status === "listening" ? "Listening..." :
                 status === "transcribing" ? "Transcribing..." :
                 status === "thinking" ? "Thinking..." : "Speaking..."}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {subtitle || (status === "idle" ? "Start a conversation" : "...")}
              </p>
            </div>
            
            <Button
              onClick={status === "idle" ? startSession : stopSession}
              className={`rounded-full px-6 py-6 text-base font-medium ${
                status !== "idle" ? "bg-destructive hover:bg-destructive/90" : "hover:opacity-90 text-white"
              }`}
              style={{ backgroundColor: status !== "idle" ? undefined : config.primaryColor }}
            >
              {status !== "idle" ? "Stop" : "Start"}
            </Button>
          </div>

          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 rounded-full hover:bg-muted flex-shrink-0">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </>
  );
}