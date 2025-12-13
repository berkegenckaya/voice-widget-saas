"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Mic, X } from "lucide-react";

/** ---------- Audio RMS Hook (visual only) ---------- */
function useAudioRMS(stream?: MediaStream | null) {
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataRef = useRef<Uint8Array | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const [rms, setRms] = useState(0);

  useEffect(() => {
    let src: MediaStreamAudioSourceNode | null = null;

    const cleanup = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      try { src?.disconnect(); } catch {}
      analyserRef.current = null;
      dataRef.current = null;
    };

    cleanup();

    const has = !!stream && stream.getAudioTracks().length > 0;
    if (!stream || !has) {
      setRms(0);
      return cleanup;
    }

    if (!ctxRef.current) {
      ctxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const ctx = ctxRef.current;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.85;

    src = ctx.createMediaStreamSource(stream);
    src.connect(analyser);

    analyserRef.current = analyser;
    dataRef.current = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      const a = analyserRef.current;
      const arr = dataRef.current;
      if (!a || !arr) return;

      a.getByteTimeDomainData(arr as any);
      let sum = 0;
      for (let i = 0; i < arr.length; i++) {
        const v = (arr[i] - 128) / 128;
        sum += v * v;
      }
      setRms(Math.sqrt(sum / arr.length));
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return cleanup;
  }, [stream]);

  useEffect(() => {
    return () => {
      try { ctxRef.current?.close(); } catch {}
      ctxRef.current = null;
    };
  }, []);

  return { rms };
}

/** ---------- Logo ---------- */
function TalkingLogo({ rms, color }: { rms: number; color: string }) {
  const power = Math.min(Math.max((rms - 0.01) * 3.5, 0), 1);
  const scale = 1 + power * 0.2;
  const glow = power * 20;

  return (
    <div
      className="grid place-items-center rounded-full border border-border"
      style={{
        width: 60,
        height: 60,
        transform: `scale(${scale})`,
        transition: "transform 60ms linear",
        boxShadow: `0 0 ${glow}px ${color}66`,
        backgroundColor: `${color}33`,
      }}
      aria-label="Speaking indicator"
    >
      <Mic className="h-6 w-6" style={{ color }} />
    </div>
  );
}

type Log = { t: string; k?: "req" | "resp" };

interface VoicePopupProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey?: string | null;
  primaryColor?: string;
  systemPrompt?: string;
}

export default function VoicePopup({
  isOpen,
  onClose,
  apiKey,
  primaryColor: initialColor,
  systemPrompt: initialPrompt,
}: VoicePopupProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);

  // mic + sender
  const micStreamRef = useRef<MediaStream | null>(null);
  const micTrackRef = useRef<MediaStreamTrack | null>(null);
  const micSenderRef = useRef<RTCRtpSender | null>(null);

  // guards
  const sessionReadyRef = useRef(false);
  const responseInFlightRef = useRef(false);
  const responseRetryRef = useRef(0);
  const isAssistantSpeakingRef = useRef(false);

  // sampling timers
  const samplingIntervalRef = useRef<any>(null);
  const samplingCloseTimerRef = useRef<any>(null);
  const warmOpenTimerRef = useRef<any>(null);
  const responseTimeoutRef = useRef<any>(null);

  const [isConnected, setIsConnected] = useState(false);
  const [dcOpen, setDcOpen] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [remoteAudioStream, setRemoteAudioStream] = useState<MediaStream | null>(null);

  const [subtitle, setSubtitle] = useState("");
  const [isClosing, setIsClosing] = useState(false);
  const [isValid, setIsValid] = useState<boolean | null>(null);

  const [status, setStatus] = useState<"idle" | "listening" | "responding" | "speaking">("idle");

  const [config, setConfig] = useState({
    primaryColor: initialColor || "#000000",
    systemPrompt: initialPrompt || "You are a helpful AI assistant.",
  });

  const MODEL = useMemo(
    () => process.env.NEXT_PUBLIC_REALTIME_MODEL || "gpt-4o-mini-realtime-preview-2024-12-17",
    []
  );

  const { rms: remoteRms } = useAudioRMS(remoteAudioStream);

  const log = (t: string, k?: Log["k"]) => {
    console.log(`[VoicePopup] ${t}`);
    // logs UI'sini kaldırmıştın, istersen geri ekleriz
  };

  /** Validate API Key */
  useEffect(() => {
    if (!apiKey) {
      setIsValid(false);
      return;
    }

    async function validate() {
      try {
        const res = await fetch(`/api/validate?key=${encodeURIComponent(apiKey as string)}`);
        const data = await res.json();
        setIsValid(data.valid);

        if (data.valid) {
          setConfig({
            primaryColor: data.primaryColor || "#000000",
            systemPrompt: data.systemPrompt || "You are a helpful AI assistant.",
          });
        }
      } catch (e) {
        console.error("Validation error:", e);
        setIsValid(false);
      }
    }

    validate();
  }, [apiKey]);

  /** Cleanup on close */
  useEffect(() => {
    if (!isOpen) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 400);
  };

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

  /** -------- Mic gating (REAL cost saver) -------- */
  async function micOpen() {
    const sender = micSenderRef.current;
    const track = micTrackRef.current;
    if (!sender) return;
    try {
      await sender.replaceTrack(track);
    } catch (e) {
      console.error("micOpen replaceTrack error:", e);
    }
  }

  async function micClose() {
    const sender = micSenderRef.current;
    if (!sender) return;
    try {
      await sender.replaceTrack(null);
    } catch (e) {
      console.error("micClose replaceTrack error:", e);
    }
  }

  function stopSampling() {
    if (samplingIntervalRef.current) clearInterval(samplingIntervalRef.current);
    samplingIntervalRef.current = null;

    if (samplingCloseTimerRef.current) clearTimeout(samplingCloseTimerRef.current);
    samplingCloseTimerRef.current = null;
  }

  /**
   * Sampling strategy (middle ground):
   * - every 800ms open mic for 180ms
   * - reduces cost drastically while still catching speech starts
   */
  function startSampling() {
    stopSampling();
    samplingIntervalRef.current = setInterval(async () => {
      // if assistant speaking/responding, don't sample (avoid echo + cost)
      if (isAssistantSpeakingRef.current || status === "speaking" || status === "responding") return;
      await micOpen();
      samplingCloseTimerRef.current = setTimeout(() => {
        micClose();
      }, 180);
    }, 800);
  }

  /** Barge-in */
  function bargeIn() {
    if (isAssistantSpeakingRef.current || status === "speaking" || status === "responding") {
      try { audioRef.current?.pause(); } catch {}
      try { dcRef.current?.send(JSON.stringify({ type: "response.cancel" })); } catch {}
      isAssistantSpeakingRef.current = false;
      responseInFlightRef.current = false;
      setStatus("listening");
    }
  }

  function clearResponseTimeout() {
    if (responseTimeoutRef.current) clearTimeout(responseTimeoutRef.current);
    responseTimeoutRef.current = null;
  }

  function armResponseTimeout() {
    clearResponseTimeout();
    responseTimeoutRef.current = setTimeout(async () => {
      // if still in flight, do ONE retry
      if (!responseInFlightRef.current) return;
      if (responseRetryRef.current >= 1) return;

      responseRetryRef.current += 1;
      console.warn("[VoicePopup] response timeout -> retry once");

      // small mic pulse then response.create (sometimes helps when last frames missed)
      try {
        await micOpen();
        setTimeout(() => micClose(), 200);
      } catch {}

      safeSend({ type: "response.create", response: { modalities: ["audio", "text"] } });
    }, 2500);
  }

  async function start() {
    try {
      // reset
      setDcOpen(false);
      setSessionReady(false);
      sessionReadyRef.current = false;
      setSubtitle("");
      setStatus("idle");

      responseInFlightRef.current = false;
      responseRetryRef.current = 0;
      isAssistantSpeakingRef.current = false;
      clearResponseTimeout();
      stopSampling();

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: ["stun:stun.l.google.com:19302"] }],
      });
      pcRef.current = pc;

      pc.oniceconnectionstatechange = () => log(`ice: ${pc.iceConnectionState}`);
      pc.onconnectionstatechange = () => log(`pc: ${pc.connectionState}`);
      pc.onicegatheringstatechange = () => log(`iceGather: ${pc.iceGatheringState}`);

      // Receive remote audio
      pc.addTransceiver("audio", { direction: "recvonly" });

      const remoteStream = new MediaStream();
      pc.ontrack = (e) => {
        if (e.track.kind === "audio") {
          remoteStream.addTrack(e.track);
          setRemoteAudioStream(remoteStream);
          if (audioRef.current) {
            audioRef.current.srcObject = remoteStream;
            audioRef.current.muted = false;
            audioRef.current.play().catch((err) => log(`audio.play err: ${String(err)}`));
          }
          log("remote audio attached");
        }
      };

      // Mic
      const mic = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      micStreamRef.current = mic;
      micTrackRef.current = mic.getAudioTracks()[0] ?? null;
      if (!micTrackRef.current) throw new Error("No mic track");

      // Add track (for negotiation), then close mic (replaceTrack null)
      const sender = pc.addTrack(micTrackRef.current, mic);
      micSenderRef.current = sender;

      // data channel
      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;

      dc.onopen = async () => {
        setDcOpen(true);
        log("dc: open");

        await safeSend({
          type: "session.update",
          session: {
            modalities: ["audio", "text"],
            voice: "coral",
            instructions: config.systemPrompt,
            turn_detection: { type: "server_vad" },
            // istersen transcript aç:
            // input_audio_transcription: { model: "gpt-4o-mini-transcribe" },
          },
        });

        // Warm-open (first 2s) to avoid missing first syllable
        await micOpen();
        warmOpenTimerRef.current = setTimeout(() => {
          micClose();
          startSampling();
        }, 2000);

        // Initial greeting (model voice)
        setTimeout(() => {
          safeSend({
            type: "response.create",
            response: {
              modalities: ["audio", "text"],
              instructions: "Say a very short greeting like 'Hello, how can I help you?' based on your persona.",
            },
          });
        }, 400);

        log("sent: session.update & greeting");
      };

      dc.onmessage = async (e) => {
        const s = e.data?.toString?.() ?? "";
        let msg: any = null;
        try { msg = JSON.parse(s); } catch { return; }

        // session ready
        if (msg.type === "session.created" || msg.type === "session.updated") {
          sessionReadyRef.current = true;
          setSessionReady(true);
          setStatus("listening");
          log("session ready");
        }

        // subtitles
        if (msg.type === "response.output_text.delta" && msg.delta) {
          setSubtitle((prev) => (prev + msg.delta).slice(-600));
        }

        // assistant speaking detection
        if (msg.type === "response.output_audio.delta") {
          isAssistantSpeakingRef.current = true;
          setStatus("speaking");
          stopSampling();
          await micClose(); // avoid echo + cost while assistant speaks
        }

        if (msg.type === "response.done") {
          isAssistantSpeakingRef.current = false;
          responseInFlightRef.current = false;
          responseRetryRef.current = 0;
          clearResponseTimeout();
          setStatus("listening");
          await micClose();
          startSampling();
          log("response done");
        }

        // server vad: user started speaking
        if (msg.type === "input_audio_buffer.speech_started") {
  if (!sessionReadyRef.current) return;

  bargeIn();          // asistan konuşuyorsa kes
  stopSampling();     // sampling durur
  await micOpen();    // mic TAM açık
  setStatus("listening");

  // ❌ response.create YOK
}
        // server vad: user ended speaking -> create response once
        if (msg.type === "input_audio_buffer.speech_stopped") {
          if (!sessionReadyRef.current) return;

          // let last audio frames flush before closing
          setTimeout(() => micClose(), 250);

          if (responseInFlightRef.current) return;
          responseInFlightRef.current = true;
          responseRetryRef.current = 0;

          setStatus("responding");

          safeSend({ type: "response.create", response: { modalities: ["audio", "text"] } });
          armResponseTimeout();
          log("sent: response.create");
        }

        if (msg.type === "error") {
          console.error("[Realtime error]", msg);
          responseInFlightRef.current = false;
          isAssistantSpeakingRef.current = false;
          clearResponseTimeout();
          setStatus("listening");
          startSampling();
        }
      };

      dc.onclose = () => {
        setDcOpen(false);
        log("dc: close");
      };
      dc.onerror = (e) => log(`dc error: ${String(e)}`);

      // SDP
      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      await pc.setLocalDescription(offer);

      await new Promise<void>((resolve) => {
        if (pc.iceGatheringState === "complete") return resolve();
        const onState = () => {
          if (pc.iceGatheringState === "complete") {
            pc.removeEventListener("icegatheringstatechange", onState);
            resolve();
          }
        };
        pc.addEventListener("icegatheringstatechange", onState);
      });
      log("offer ready");

      const localSDP = pc.localDescription?.sdp!;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);

      const res = await fetch(`/api/realtime?model=${encodeURIComponent(MODEL)}`, {
        method: "POST",
        headers: { "Content-Type": "application/sdp" },
        body: localSDP,
        signal: controller.signal,
      }).catch((e) => {
        throw new Error("fetch failed: " + (e?.message ?? String(e)));
      });
      clearTimeout(timer);

      if (!res.ok) {
        const errText = await res.text();
        log("ERROR BODY (first 500):\n" + errText.slice(0, 500));
        throw new Error(`upstream error: ${res.status}`);
      }

      const answerSDP = await res.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSDP });

      // start closed + sampling handled by dc.onopen warmopen
      await micClose();

      setIsConnected(true);
      setStatus("listening");
      log("setRemoteDescription: ok");
    } catch (e: any) {
      console.error(e);
      log("start error: " + (e?.message ?? String(e)));
      setIsConnected(false);
      stop();
    }
  }

  function stop() {
    setIsConnected(false);
    setDcOpen(false);

    setSessionReady(false);
    sessionReadyRef.current = false;

    responseInFlightRef.current = false;
    responseRetryRef.current = 0;
    isAssistantSpeakingRef.current = false;

    setRemoteAudioStream(null);
    setSubtitle("");
    setStatus("idle");

    clearResponseTimeout();
    stopSampling();

    if (warmOpenTimerRef.current) clearTimeout(warmOpenTimerRef.current);
    warmOpenTimerRef.current = null;

    try { dcRef.current?.close(); } catch {}
    dcRef.current = null;

    try {
      pcRef.current?.getSenders().forEach((s) => {
        try { s.track?.stop(); } catch {}
      });
      pcRef.current?.close();
    } catch {}
    pcRef.current = null;

    micSenderRef.current = null;
    micTrackRef.current = null;

    try {
      if (micStreamRef.current) micStreamRef.current.getTracks().forEach((t) => t.stop());
    } catch {}
    micStreamRef.current = null;

    const el = audioRef.current;
    if (el?.srcObject) {
      try { (el.srcObject as MediaStream).getTracks().forEach((t) => t.stop()); } catch {}
      el.srcObject = null;
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-transparent"
        onClick={handleClose}
        style={{
          animation: isClosing ? "fadeOut 0.4s ease-out" : "fadeIn 0.4s ease-out",
        }}
      />

      <div
        className="fixed z-50 w-full max-w-[500px] h-[80px] overflow-hidden rounded-3xl shadow-2xl bg-background"
        style={{
          animation: isClosing
            ? "slideOutPopup 0.4s cubic-bezier(0.16, 1, 0.3, 1)"
            : "slideInPopup 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        <div className="flex items-center gap-6 p-2">
          <div className="flex-shrink-0">
            <TalkingLogo rms={remoteRms} color={config.primaryColor} />
          </div>

          <div className="flex-1 flex items-center justify-between gap-4">
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium text-foreground truncate">
                {status === "idle"
                  ? "Voice Assistant"
                  : status === "listening"
                  ? "Listening..."
                  : status === "responding"
                  ? "Thinking..."
                  : "Speaking..."}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {subtitle || (isConnected ? "Speak to interact" : "Start a conversation")}
              </p>
            </div>

            <Button
              onClick={isConnected ? stop : start}
              className={`rounded-full px-6 py-6 text-base font-medium ${
                isConnected ? "bg-destructive hover:bg-destructive/90" : "hover:opacity-90 text-white"
              }`}
              style={{ backgroundColor: isConnected ? undefined : config.primaryColor }}
            >
              {isConnected ? "Stop" : "Start"}
            </Button>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className="h-8 w-8 rounded-full hover:bg-muted flex-shrink-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <audio ref={audioRef} autoPlay playsInline muted={false} className="hidden" />
      </div>
    </>
  );
}
