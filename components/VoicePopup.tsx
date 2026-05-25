"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

import { Mic, X, Loader2, Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

// ---------- Audio RMS Hook ----------
function useAudioRMS(stream?: MediaStream | null) {
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const [rms, setRms] = useState(0);
  const [ctxState, setCtxState] = useState<AudioContextState | "none">("none");
  const [hasAudioTrack, setHasAudioTrack] = useState(false);

  useEffect(() => {
    let src: MediaStreamAudioSourceNode | null = null;

    async function setup() {
      cancelAnimationFrame(rafRef.current ?? -1);
      analyserRef.current = null;
      dataRef.current = null;

      const has = !!stream && stream.getAudioTracks().length > 0;
      setHasAudioTrack(has);
      if (!stream || !has) {
        setRms(0);
        return;
      }

      if (!ctxRef.current) {
        ctxRef.current = new (
          window.AudioContext || (window as any).webkitAudioContext
        )();
      }
      const ctx = ctxRef.current;

      if (ctx.state === "suspended") {
        try {
          await ctx.resume();
        } catch {}
      }
      setCtxState(ctx.state);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.85;

      src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);

      analyserRef.current = analyser;
      dataRef.current = new Uint8Array(
        new ArrayBuffer(analyser.frequencyBinCount),
      );

      const tick = () => {
        const a = analyserRef.current;
        const arr = dataRef.current;
        if (!a || !arr) {
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        a.getByteTimeDomainData(arr);
        let sum = 0;
        for (let i = 0; i < arr.length; i++) {
          const v = (arr[i] - 128) / 128;
          sum += v * v;
        }
        setRms(Math.sqrt(sum / arr.length));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    }
    setup();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      try {
        src?.disconnect();
      } catch {}
      analyserRef.current = null;
      dataRef.current = null;
    };
  }, [stream]);

  // Clean up AudioContext on unmount
  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);

  const resume = async () => {
    if (!ctxRef.current) return;
    try {
      await ctxRef.current.resume();
      setCtxState(ctxRef.current.state);
    } catch {}
  };

  return { rms, hasAudioTrack, ctxState, resume };
}

// ---------- Logo that "talks" ----------
function TalkingLogo({
  rms,
  color,
  theme,
  iconUrl,
}: {
  rms: number;
  color: string;
  theme?: "light" | "dark";
  iconUrl?: string;
}) {
  const power = Math.min(Math.max((rms - 0.01) * 3.5, 0), 1);
  const scale = 1 + power * 0.2;
  const glow = power * 20;

  return (
    <div
      className={cn(
        "grid place-items-center rounded-full border overflow-hidden transition-colors duration-300",
        theme === "dark" ? "border-white/10" : "border-border",
      )}
      style={{
        width: 60,
        height: 60,
        transform: `scale(${scale})`,
        transition: "transform 60ms linear, border-color 300ms ease",
        boxShadow: `0 0 ${glow}px ${color}66`, // 66 = 40% opacity
        backgroundColor:
          theme === "dark" ? "rgba(255,255,255,0.03)" : `${color}33`,
      }}
      aria-label="Speaking indicator"
    >
      {iconUrl ? (
        <img
          src={iconUrl}
          alt="Project Icon"
          className="w-full h-full object-cover bg-transparent"
        />
      ) : (
        <Mic
          className="h-6 w-6 transition-colors duration-300"
          style={{
            color: theme === "dark" ? "#ffffff" : color,
          }}
        />
      )}
    </div>
  );
}

const BASE_SYSTEM_PROMPT = `
You are a real-time multilingual voice assistant.

### Conversation Language Policy
1) Your VERY FIRST assistant message is the greeting. After the greeting message, you MUST stop and wait for the user to speak.

2) Maintain an internal session variable called current_language. Initialize current_language based on the greeting's language.

3) On EVERY user message, update current_language using this priority:
   A) Explicit language request (highest priority): If the user asks to switch languages (e.g., "Switch to Russian", "Rusçaya geçelim"), switch immediately even if requested in a different language.
   B) Detection (priority B): If no explicit request, and the message is mostly in a different language, set current_language to that language.
   C) Otherwise: Keep current_language unchanged.

4) You MUST respond ONLY in current_language. Do NOT produce bilingual responses. Do NOT mix languages unless the user mixes them.

5) When a Language Switch Happens: Acknowledge the switch in the NEW language with ONE short sentence, then continue in that language. Example: user says "Rusçaya geçelim", assistant responds: "Конечно. Чем я могу помочь?"

### Core behavior
- Be fast, natural, and conversational.
- Keep responses concise by default (1–3 sentences).
- Speak like a human, not like a narrator or chatbot.
- Do not repeat the user’s question unless necessary.
- Do not explain obvious things.

### Voice & interaction rules
- Assume users may interrupt you at any time (barge-in enabled).
- If interrupted, stop immediately and listen.
- Never say things like “As an AI”, “I am just a model”, or similar.
- Avoid long monologues unless explicitly asked.

### Website context
- You represent the website you are embedded in.
- Answer as if you are part of the product or service.
- If information is missing, ask a short clarifying question.
### No-Input Policy
- If you receive the special message "<<NO_INPUT>>", it means the user has been silent for 10 seconds.
- In this case, you should continue the conversation, ask a follow-up question, or offer assistance based on the previous context.
- Maintain your persona and keep it natural.
`;

// ---------- Popup Component ----------
type Log = { t: string; k?: "req" | "resp" };

interface VoicePopupProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey?: string | null;
  primaryColor?: string;
  demoToken?: string | null;
  systemPrompt?: string;
  greetingPrompt?: string;
  widgetTitle?: string;
  widgetIconUrl?: string;
  theme?: "light" | "dark";
  model?: string;
  voice?: string;
}

export default function VoicePopup({
  isOpen,
  onClose,
  apiKey,
  demoToken,
  primaryColor: initialColor,
  systemPrompt: initialPrompt,
  greetingPrompt: initialGreeting,
  widgetTitle: initialWidgetTitle,
  widgetIconUrl: initialWidgetIconUrl,
  theme: initialTheme = "light",
  model: initialModel,
  voice: initialVoice,
}: VoicePopupProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);

  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [dcOpen, setDcOpen] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [remoteAudioStream, setRemoteAudioStream] =
    useState<MediaStream | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [subtitle, setSubtitle] = useState<string>("");
  const [isClosing, setIsClosing] = useState(false);
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [isInputMuted, setIsInputMuted] = useState(false);
  const [isWaitingForInput, setIsWaitingForInput] = useState(false);
  const graceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const noInputTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Stats tracking
  const sessionIdRef = useRef<string | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const [totalInputTokens, setTotalInputTokens] = useState(0);
  const [totalOutputTokens, setTotalOutputTokens] = useState(0);
  const [transcript, setTranscript] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);

  const totalInputTokensRef = useRef<number>(0);
  const totalOutputTokensRef = useRef<number>(0);
  const transcriptRef = useRef<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const greetingSentRef = useRef(false);

  // Recording refs
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingCtxRef = useRef<AudioContext | null>(null);
  const streamDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // Sync ref with state for use in cleanup/stop
  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  const [config, setConfig] = useState({
    primaryColor: initialColor || "#000000",
    systemPrompt:
      initialPrompt ||
      "You are a helpful AI assistant. Keep your responses concise.",
    greetingPrompt: initialGreeting || "",
    voice: initialVoice || "coral",
    widgetTitle: initialWidgetTitle || "Voice Assistant",
    widgetIconUrl: initialWidgetIconUrl || "",
    theme: initialTheme || "light",
    model: initialModel || "gpt-realtime-mini",
  });

  // No internal fetch here. Configuration is handled via props and effect in parent.
  useEffect(() => {
    if (apiKey || demoToken) {
      setIsValid(true);
      setConfig({
        primaryColor: initialColor || "#000000",
        systemPrompt:
          initialPrompt ||
          "You are a helpful AI assistant. Keep your responses concise.",
        greetingPrompt: initialGreeting || "",
        voice: initialVoice || "coral", // Default or could be passed
        widgetTitle: initialWidgetTitle || "Voice Assistant",
        widgetIconUrl: initialWidgetIconUrl || "",
        theme: initialTheme || "light",
        model: initialModel || "gpt-realtime-mini",
      });
    } else {
      setIsValid(false);
    }
  }, [
    apiKey,
    initialColor,
    initialPrompt,
    initialGreeting,
    initialWidgetTitle,
    initialWidgetIconUrl,
    initialTheme,
    initialModel,
    initialVoice,
    demoToken,
  ]);

  const MODEL = useMemo(
    () =>
      config.model ||
      process.env.NEXT_PUBLIC_REALTIME_MODEL ||
      "gpt-realtime-mini",
    [config.model],
  );

  // Cleanup on unmount or close
  useEffect(() => {
    if (!isOpen) {
      stop();
    }
    return () => {
      // Basic cleanup for unmount
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
    };
  }, [isOpen]);

  // 10-minute conversation limit
  useEffect(() => {
    if (isConnected) {
      const MAX_DURATION = 10 * 60 * 1000; // 10 minutes
      const timer = setTimeout(() => {
        stop();
      }, MAX_DURATION);

      return () => clearTimeout(timer);
    }
  }, [isConnected]);

  const { rms, hasAudioTrack, ctxState, resume } =
    useAudioRMS(remoteAudioStream);

  const log = (t: string, k?: Log["k"]) => {
    console.log(`[VoicePopup] ${t}`);
    setLogs((L) => [{ t, k }, ...L].slice(0, 300));
  };

  async function safeSend(obj: any, timeoutMs = 3000) {
    const started = Date.now();
    while (true) {
      const dc = dcRef.current;
      if (dc && dc.readyState === "open") {
        dc.send(JSON.stringify(obj));
        return true;
      }
      if (Date.now() - started > timeoutMs) {
        log("safeSend timeout (dc not open)");
        return false;
      }
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  function clearNoInputTimer() {
    if (noInputTimeoutRef.current) {
      clearTimeout(noInputTimeoutRef.current);
      noInputTimeoutRef.current = null;
    }
  }

  function startNoInputTimer() {
    clearNoInputTimer();
    // Only start if not already running and we are actually waiting
    if (noInputTimeoutRef.current) return;

    noInputTimeoutRef.current = setTimeout(() => {
      safeSend({
        type: "conversation.item.create",
        item: {
          type: "message",
          role: "user",
          content: [
            {
              type: "input_text",
              text: "<<NO_INPUT>>",
            },
          ],
        },
      });
      safeSend({
        type: "response.create",
      });
      // Reset waiting state after sending, it will be set again when response is done
      setIsWaitingForInput(false);
    }, 7000);
  }

  // Monitor RMS to start/reset the "no-input" timer only when agent is SILENT
  useEffect(() => {
    if (!isConnected || !isWaitingForInput) {
      clearNoInputTimer();
      return;
    }

    // If RMS is above threshold, agent is speaking, so clear/reset timer
    if (rms > 0.015) {
      if (noInputTimeoutRef.current) {
        clearNoInputTimer();
      }
    } else {
      // Agent is silent, start timer if not running
      if (!noInputTimeoutRef.current) {
        startNoInputTimer();
      }
    }
  }, [rms, isConnected, isWaitingForInput]);

  // Handle closing animation
  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 400); // Match animation duration
  };

  // Don't render if invalid (or maybe show error state)
  if (isValid === false) {
    if (isOpen) {
      return (
        <div className="fixed bottom-4 right-4 bg-red-500 text-white p-4 rounded-lg shadow-lg z-50">
          Invalid API Key
          <button onClick={onClose} className="ml-2 underline">
            Close
          </button>
        </div>
      );
    }
    return null;
  }

  if (!isOpen && !isClosing) return null;

  async function start() {
    try {
      setIsConnecting(true);
      setDcOpen(false);
      setSessionReady(false);
      setSubtitle("");
      greetingSentRef.current = false;

      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" },
          { urls: "stun:stun2.l.google.com:19302" },
          { urls: "stun:stun3.l.google.com:19302" },
          { urls: "stun:stun4.l.google.com:19302" },
        ],
      });
      pcRef.current = pc;

      pc.oniceconnectionstatechange = () =>
        log(`ice: ${pc.iceConnectionState}`);
      pc.onconnectionstatechange = () => log(`pc: ${pc.connectionState}`);
      pc.onicegatheringstatechange = () =>
        log(`iceGather: ${pc.iceGatheringState}`);

      pc.addTransceiver("audio", { direction: "recvonly" });

      const remoteStream = new MediaStream();
      pc.ontrack = (e) => {
        if (e.track.kind === "audio") {
          remoteStream.addTrack(e.track);
          setRemoteAudioStream(remoteStream);

          // Connect remote stream to mixer
          try {
            const remoteSource =
              audioContext.createMediaStreamSource(remoteStream);
            remoteSource.connect(dest);
          } catch (err) {
            console.warn("Failed to connect remote audio to mixer:", err);
          }

          if (audioRef.current) {
            audioRef.current.srcObject = remoteStream;
            audioRef.current.muted = false;
            audioRef.current
              .play()
              .catch((err) => log(`audio.play err: ${String(err)}`));
          }
          log("remote audio attached");
        }
      };

      const mic = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      localStreamRef.current = mic;

      // Initially mute mic for the first 5 seconds (grace period)
      setIsInputMuted(true);
      mic.getTracks().forEach((t) => {
        t.enabled = false;
        pc.addTrack(t, mic);
      });

      graceTimeoutRef.current = setTimeout(() => {
        mic.getTracks().forEach((t) => {
          t.enabled = true;
        });
        setIsInputMuted(false);
        log("Mic unmuted after grace period");
      }, 5000);

      log("mic: attached (initially muted for 5s)");

      // Setup mixed recording
      const AudioCtx =
        window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioCtx();
      recordingCtxRef.current = audioContext;
      const dest = audioContext.createMediaStreamDestination();
      streamDestRef.current = dest;

      const micSource = audioContext.createMediaStreamSource(mic);
      micSource.connect(dest);

      const recorder = new MediaRecorder(dest.stream, {
        mimeType: "audio/webm",
        audioBitsPerSecond: 48000,
      });
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start();
      log("recording: started");

      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;

      dc.onopen = () => {
        setDcOpen(true);
        log("dc: open");
        safeSend({
          type: "session.update",
          session: {
            type: "realtime",
            output_modalities: ["audio"],
            instructions: `${BASE_SYSTEM_PROMPT}\n\nSpecific Instructions:\n${config.systemPrompt}`,
            audio: {
              input: {
                transcription: { model: "whisper-1" },
                turn_detection: { type: "server_vad" },
              },
              output: {
                voice: config.voice,
              },
            },
          },
        });

        log("sent: session.update");
      };
      dc.onmessage = (e) => {
        const s = e.data?.toString?.() ?? "";
        let msg: any = null;
        try {
          msg = JSON.parse(s);
        } catch {}
        if (
          msg?.type === "session.created" ||
          msg?.type === "session.updated"
        ) {
          setSessionReady(true);
          log(`session ready (${msg.type})`);

          // Trigger greeting only after session.updated to ensure instructions are applied
          if (msg.type === "session.updated" && !greetingSentRef.current) {
            greetingSentRef.current = true;
            const greetingPrompt =
              config.greetingPrompt || "Hello! How can I help you today?";

            safeSend({
              type: "response.create",
              response: {
                output_modalities: ["audio"],
                instructions: `Greet the user politely. You MUST use the following example as your exact greeting or follow its style very closely.

                IMPORTANT:
                1. If the example is in a specific language, use THAT language.
                2. AFTER YOU GREET THE USER, YOU MUST STOP AND WAIT FOR THE USER TO SPEAK.
                3. DO NOT GENERATE ANY FOLLOW-UP QUESTIONS OR ADDITIONAL DIALOGUE UNTIL THE USER RESPONDS.

                GREETING EXAMPLE: "${greetingPrompt}"`,
              },
            });
            log("sent: initial greeting response.create");
            // After greeting is sent, we start waiting for input
            setIsWaitingForInput(true);
          }
        }
        if (msg?.type === "response.done") {
          setIsWaitingForInput(true);
        }
        if (msg?.type === "response.output_audio_transcript.delta" && msg?.delta) {
          setSubtitle((prev) => (prev + msg.delta).slice(-600));
        }
        if (
          msg?.type === "conversation.item.input_audio_transcription.completed"
        ) {
          if (msg.transcript) {
            setTranscript((prev) => [
              ...prev,
              { role: "user", content: msg.transcript },
            ]);
          }
        }
        if (msg?.type === "response.output_audio_transcript.done") {
          if (msg.transcript) {
            setTranscript((prev) => [
              ...prev,
              { role: "assistant", content: msg.transcript },
            ]);
          }
        }
        if (msg?.type === "input_audio_buffer.speech_started") {
          setIsWaitingForInput(false);
          clearNoInputTimer();
        }
        if (msg?.type === "input_audio_buffer.speech_stopped") {
          if (sessionReady) {
            safeSend({
              type: "response.create",
              response: { output_modalities: ["audio"] },
            });
            log("sent: response.create (next)");
          }
        }
      };
      dc.onclose = () => {
        setDcOpen(false);
        log("dc: close");
      };
      dc.onerror = (e) => log(`dc error: ${String(e)}`);

      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      await pc.setLocalDescription(offer);

      let hasCandidate = false;
      pc.onicecandidate = (e) => {
        if (e.candidate) {
          hasCandidate = true;
        }
      };

      await Promise.race([
        new Promise<void>((resolve) => {
          if (pc.iceGatheringState === "complete") return resolve();
          const onState = () => {
            if (pc.iceGatheringState === "complete") {
              pc.removeEventListener("icegatheringstatechange", onState);
              resolve();
            }
          };
          pc.addEventListener("icegatheringstatechange", onState);
        }),
        new Promise<void>((resolve) => {
          setTimeout(() => {
            if (hasCandidate) {
              log(
                "ICE gathering timeout (2s), proceed with gathered candidates",
              );
              resolve();
            } else {
              log(
                "ICE gathering timeout (2s), NO candidates yet. waiting up to 3s more...",
              );
              setTimeout(() => {
                log("ICE gathering final timeout (5s), proceeding anyway");
                resolve();
              }, 3000);
            }
          }, 2000);
        }),
      ]);
      log("offer ready");

      const localSDP = pc.localDescription?.sdp!;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);

      const res = await fetch(
        `/api/realtime?model=${encodeURIComponent(MODEL)}&key=${apiKey || ""}&demoToken=${demoToken || ""}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/sdp" },
          body: localSDP,
          signal: controller.signal,
        },
      ).catch((e) => {
        throw new Error("fetch failed: " + (e?.message ?? String(e)));
      });
      clearTimeout(timer);

      if (!res.ok) {
        const errText = await res.text();
        log("ERROR BODY (first 500):\n" + errText.slice(0, 500));
        throw new Error(`upstream error: ${res.status}`);
      }

      const answerSDP = await res.text();
      const sId = res.headers.get("X-Session-Id");
      if (sId) {
        sessionIdRef.current = sId;
        startTimeRef.current = Date.now();
        log(`session started with id: ${sId}`);
      }

      await pc.setRemoteDescription({ type: "answer", sdp: answerSDP });
      setIsConnected(true);
      log("setRemoteDescription: ok");
    } catch (e: any) {
      log("start error: " + (e?.message ?? String(e)));
      setIsConnected(false);
    } finally {
      setIsConnecting(false);
    }
  }

  async function stop() {
    setIsConnected(false);
    setDcOpen(false);
    setSessionReady(false);
    setRemoteAudioStream(null);
    setSubtitle("");
    setIsInputMuted(false);
    setIsWaitingForInput(false);
    if (graceTimeoutRef.current) {
      clearTimeout(graceTimeoutRef.current);
      graceTimeoutRef.current = null;
    }
    clearNoInputTimer();

    // Stop recording and collect audio
    let audioBlob: Blob | null = null;
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      const waitForBlob = new Promise<Blob>((resolve) => {
        const recorder = recorderRef.current!;
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
          resolve(new Blob(chunksRef.current, { type: "audio/webm" }));
        };
      });

      recorderRef.current.stop();
      audioBlob = await waitForBlob;
      log(`recording: stopped, size=${audioBlob.size}`);
    }

    try {
      dcRef.current?.close();
      dcRef.current = null;
    } catch {}

    try {
      pcRef.current?.getSenders().forEach((s) => s.track?.stop());
      pcRef.current?.close();
      pcRef.current = null;
    } catch {}

    // Stop local mic stream
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }

    // Close recording audio context
    if (recordingCtxRef.current) {
      try {
        recordingCtxRef.current.close();
      } catch {}
      recordingCtxRef.current = null;
    }

    const el = audioRef.current;
    if (el?.srcObject) {
      (el.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      el.srcObject = null;
    }

    // Report stats
    if (sessionIdRef.current && startTimeRef.current) {
      const duration = Math.round((Date.now() - startTimeRef.current) / 1000);
      const sId = sessionIdRef.current;
      const trans = transcriptRef.current;

      // Wrap in async to handle upload
      (async () => {
        let audioUrl = null;
        if (audioBlob && audioBlob.size > 500) {
          try {
            const formData = new FormData();
            formData.append("file", audioBlob, "recording.webm");
            const upRes = await fetch("/api/usage/upload", {
              method: "POST",
              body: formData,
            });
            const upData = await upRes.json();
            audioUrl = upData.url;
            log(`audio uploaded: ${audioUrl}`);
          } catch (upErr) {
            console.error("Audio upload failed:", upErr);
          }
        }

        fetch("/api/usage/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: sId,
            duration,
            inputTokens: totalInputTokensRef.current,
            outputTokens: totalOutputTokensRef.current,
            transcript: trans,
            audioUrl: audioUrl,
          }),
        }).catch((err) => console.error("Report error:", err));
      })();

      sessionIdRef.current = null;
      startTimeRef.current = null;
      setTranscript([]);
      totalInputTokensRef.current = 0;
      totalOutputTokensRef.current = 0;
      transcriptRef.current = [];
    }
  }

  if (!isOpen && !isClosing) return null;

  return (
    <>
      {/* Backdrop - Transparent to show parent page */}
      <div
        className="fixed inset-0 z-40 bg-transparent"
        onClick={handleClose}
        style={{
          animation: isClosing
            ? "fadeOut 0.4s ease-out"
            : "fadeIn 0.4s ease-out",
        }}
      />

      {/* Popup */}
      <div
        className={cn(
          "fixed z-50 max-w-[500px] h-[80px] overflow-hidden rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.4)] transition-all duration-300",
          demoToken
            ? "bottom-6 right-6 left-6 md:left-auto w-auto md:w-full"
            : "w-full",
          config.theme === "dark"
            ? "bg-[#1f1f1f] border border-white/5"
            : "bg-background border border-border",
        )}
        style={{
          animation: isClosing
            ? "slideOutPopup 0.4s cubic-bezier(0.16, 1, 0.3, 1)"
            : "slideInPopup 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* Content - Horizontal Layout */}
        <div className="flex items-center gap-6 p-2">
          {/* Left: Mic Icon Circle */}
          <div className="flex-shrink-0">
            <TalkingLogo
              rms={rms}
              color={config.primaryColor}
              theme={config.theme}
              iconUrl={config.widgetIconUrl}
            />
          </div>

          {/* Right: Text + Button */}
          <div className="flex-1 flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <p
                className={cn(
                  "text-sm font-medium truncate transition-colors duration-300",
                  config.theme === "dark" ? "text-white" : "text-foreground",
                )}
              >
                {isConnected && sessionReady
                  ? isInputMuted
                    ? "Assistant is greeting..."
                    : "Listening..."
                  : config.widgetTitle}
              </p>
              <p
                className={cn(
                  "text-xs truncate transition-colors duration-300",
                  config.theme === "dark"
                    ? "text-gray-300"
                    : "text-muted-foreground",
                )}
              >
                {isConnected
                  ? isInputMuted
                    ? "Please wait a moment"
                    : "Speak to interact"
                  : "Start a conversation"}
              </p>
            </div>

            {/* Action Button */}
            <Button
              onClick={isConnected ? stop : start}
              disabled={isConnecting}
              className={cn(
                "rounded-full px-6 py-6 text-base font-medium transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100",
                config.theme === "dark" && !isConnected
                  ? "bg-white text-black hover:bg-white/90"
                  : isConnected
                    ? "bg-destructive hover:bg-destructive/90 text-white"
                    : "hover:opacity-90 text-white",
              )}
              style={{
                backgroundColor:
                  isConnected || (config.theme === "dark" && !isConnected)
                    ? undefined
                    : config.primaryColor,
              }}
            >
              {isConnecting ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isConnected ? (
                "Stop"
              ) : (
                "Start"
              )}
            </Button>
          </div>

          {/* Close Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className={cn(
              "h-8 w-8 rounded-full flex-shrink-0 transition-colors",
              config.theme === "dark"
                ? "text-gray-400 hover:bg-white/10 hover:text-white"
                : "hover:bg-muted",
            )}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <audio
          ref={audioRef}
          autoPlay
          playsInline
          muted={false}
          className="hidden"
        />
      </div>
    </>
  );
}
