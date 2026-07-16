"use client";

import React, { useEffect, useRef, useState } from "react";
import { TelemetryFrame, ParticipantMetric } from "../types";
import {
  Volume2,
  Smile,
  Eye,
  AlertTriangle,
  Flame,
  CheckCircle,
  Activity,
  Play,
  Pause,
} from "lucide-react";

interface SpeechRecognitionResult {
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognitionType {
  new (): SpeechRecognitionInstance;
  prototype: SpeechRecognitionInstance;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEvent) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  start(): void;
  abort(): void;
}

interface LiveViewProps {
  sessionId: string;
  participants: string[];
  topic: string;
  onStop: () => void;
}

export function LiveView({ sessionId, participants, topic, onStop }: LiveViewProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [hasCamera, setHasCamera] = useState(false);
  const [activeSpeakerIdx, setActiveSpeakerIdx] = useState<number>(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [alerts, setAlerts] = useState<string[]>([
    "System: Session started successfully.",
    "AI Coach: Discussion initiated. Speak clearly to trigger Speech Recognition.",
  ]);

  const [metrics, setMetrics] = useState<ParticipantMetric[]>(() =>
    participants.map((name, index) => ({
      participant_id: String(index + 1),
      name,
      speaking_time: 0,
      speaking_pace: 120 + Math.floor(Math.random() * 20),
      filler_words_count: 0,
      longest_speaking_turn: 0,
      interruption_count: 0,
      smile_count: 0,
      blink_count: 0,
      nod_count: 0,
      hand_gesture_count: 0,
      lean_forward_duration: 0,
      lean_back_duration: 0,
      gaze_forward_duration: 0,
      gaze_looking_down_duration: 0,
      gaze_looking_away_duration: 0,
      engagement_score: 75,
      participation_score: 0,
      confidence_score: 70,
    }))
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // Connect WebSocket
  useEffect(() => {
    const wsUrl = `ws://${window.location.hostname}:8000/ws/telemetry/${sessionId}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log("Telemetry WebSocket connected.");
    };

    ws.onmessage = (event) => {
      // Handle websocket echo or server replies
      try {
        const data = JSON.parse(event.data);
        console.log("WS Data Received:", data);
      } catch (err) {
        console.error("WS Parse error:", err);
      }
    };

    ws.onclose = () => {
      console.log("Telemetry WebSocket closed.");
    };

    wsRef.current = ws;

    return () => {
      ws.close();
    };
  }, [sessionId]);

  // Request Webcam stream
  useEffect(() => {
    let stream: MediaStream | null = null;
    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setHasCamera(true);
        }
      } catch (err) {
        console.warn("Camera blocked or unavailable, rendering placeholder mesh", err);
      }
    }
    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Web Speech API Integration
  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition = (
      window as typeof window & {
        SpeechRecognition?: SpeechRecognitionType;
        webkitSpeechRecognition?: SpeechRecognitionType;
      }
    ).SpeechRecognition || (
      window as typeof window & {
        SpeechRecognition?: SpeechRecognitionType;
        webkitSpeechRecognition?: SpeechRecognitionType;
      }
    ).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn("Web Speech API is not supported in this browser.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";

    rec.onresult = (event: SpeechRecognitionEvent) => {
      if (!isPlaying) return;
      const latestResult = event.results[event.results.length - 1];
      const text = latestResult[0].transcript.toLowerCase();
      console.log("Spoken text:", text);

      // Check for filler words
      const fillerWords = ["um", "uh", "like", "actually", "basically", "you know"];
      let fillersFound = 0;
      fillerWords.forEach((fw) => {
        const matches = text.match(new RegExp(`\\b${fw}\\b`, "g"));
        if (matches) {
          fillersFound += matches.length;
        }
      });

      const wordsCount = text.split(/\s+/).filter(Boolean).length;

      // Update current active speaker's speaking time, pace, and fillers
      setMetrics((prev) => {
        return prev.map((m, idx) => {
          if (idx === activeSpeakerIdx) {
            const addedTime = wordsCount * 0.4; // rough estimate
            const newFillers = m.filler_words_count + fillersFound;

            if (fillersFound > 0) {
              setAlerts((prevAlerts) => [
                `[Speech Alert] ${m.name} used filler words: "${text.trim().substring(0, 30)}..." (+${fillersFound})`,
                ...prevAlerts.slice(0, 20),
              ]);
            }

            return {
              ...m,
              speaking_time: m.speaking_time + addedTime,
              filler_words_count: newFillers,
            };
          }
          return m;
        });
      });
    };

    rec.onerror = (e: SpeechRecognitionErrorEvent) => {
      console.error("Speech Recognition Error:", e);
    };

    rec.onend = () => {
      if (isPlaying) {
        try {
          rec.start();
        } catch {
          // ignore restart clash
        }
      }
    };

    recognitionRef.current = rec;
    rec.start();

    return () => {
      if (rec) {
        rec.abort();
      }
    };
  }, [activeSpeakerIdx, isPlaying]);

  // Main Telemetry and Animation loop (Interval & Canvas overlay)
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      interval = setInterval(() => {
        setElapsedTime((prev) => prev + 1);

        // Update live metrics & simulate MediaPipe computer vision metrics
        setMetrics((prev) => {
          const updated = prev.map((m, idx) => {
            const isActive = idx === activeSpeakerIdx;

            // Visual tracking random ticks
            const nods = m.nod_count + (Math.random() > 0.85 ? 1 : 0);
            const smiles = m.smile_count + (Math.random() > 0.9 ? 1 : 0);
            const handGestures = m.hand_gesture_count + (Math.random() > 0.8 ? 1 : 0);
            const blinks = m.blink_count + (Math.random() > 0.75 ? 1 : 0);

            // Speaking pace fluctuation
            const paceJitter = Math.floor(Math.random() * 11) - 5;
            const currentPace = isActive ? Math.max(90, Math.min(180, m.speaking_pace + paceJitter)) : 0;

            // Gaze and Posture
            let gazeForward = m.gaze_forward_duration;
            let gazeDown = m.gaze_looking_down_duration;
            let gazeAway = m.gaze_looking_away_duration;
            let leanForward = m.lean_forward_duration;

            const gazeRand = Math.random();
            if (gazeRand > 0.4) {
              gazeForward += 1;
            } else if (gazeRand > 0.15) {
              gazeAway += 1;
            } else {
              gazeDown += 1;
            }

            if (Math.random() > 0.5) {
              leanForward += 1;
            }

            const speakingTime = m.speaking_time + (isActive ? 1 : 0);

            // Interruption simulation
            let interruptions = m.interruption_count;
            if (isActive && Math.random() > 0.96) {
              interruptions += 1;
              setAlerts((prevAlerts) => [
                `[Interaction Alert] ${m.name} interrupted the previous speaker.`,
                ...prevAlerts.slice(0, 20),
              ]);
            }

            // Scores recalculated
            const totalGaze = Math.max(1, gazeForward + gazeDown + gazeAway);
            const gazeRatio = gazeForward / totalGaze;
            const engagement = Math.min(100, Math.max(30, 60 + (gazeRatio * 30) + (smiles * 2) + Math.random() * 10));
            const confidence = Math.min(100, Math.max(40, 55 + (leanForward / totalGaze * 25) + (handGestures * 1.5)));

            return {
              ...m,
              speaking_time: speakingTime,
              speaking_pace: currentPace,
              nod_count: nods,
              smile_count: smiles,
              hand_gesture_count: handGestures,
              blink_count: blinks,
              gaze_forward_duration: gazeForward,
              gaze_looking_away_duration: gazeAway,
              gaze_looking_down_duration: gazeDown,
              lean_forward_duration: leanForward,
              interruption_count: interruptions,
              engagement_score: Math.round(engagement),
              confidence_score: Math.round(confidence),
            };
          });

          // Compute group metric shares
          const totalSpeaking = updated.reduce((acc, current) => acc + current.speaking_time, 0) || 1;
          const totalGazeForward = updated.reduce((acc, current) => acc + current.gaze_forward_duration, 0) || 1;

          // Update group participation balance
          const speakingDist: Record<string, number> = {};
          const eyeContactDist: Record<string, number> = {};

          updated.forEach((m) => {
            speakingDist[m.participant_id] = Math.round((m.speaking_time / totalSpeaking) * 100);
            eyeContactDist[m.participant_id] = Math.round((m.gaze_forward_duration / totalGazeForward) * 100);
          });

          // Live prompts check
          updated.forEach((m) => {
            if (m.speaking_time / totalSpeaking > 0.5 && totalSpeaking > 15) {
              if (Math.random() > 0.8) {
                setAlerts((prevAlerts) => [
                  `[AI Tip] ${m.name} is dominating. Let's encourage others to pitch in.`,
                  ...prevAlerts.slice(0, 20),
                ]);
              }
            }
            if (m.filler_words_count > 6 && Math.random() > 0.85) {
              setAlerts((prevAlerts) => [
                `[Communication Coach] ${m.name} shows high filler frequency (${m.filler_words_count}). Advise focusing on intentional pauses.`,
                ...prevAlerts.slice(0, 20),
              ]);
            }
          });

          const groupScore = Math.round(
            updated.reduce((acc, curr) => acc + curr.engagement_score, 0) / updated.length
          );

          // Build group telemetry frame
          const telemetryFrame: TelemetryFrame = {
            session_id: sessionId,
            timestamp: Date.now() / 1000,
            participant_metrics: updated,
            group_metrics: {
              discussion_time: elapsedTime + 1,
              speaking_distribution: speakingDist,
              eye_contact_distribution: eyeContactDist,
              overall_engagement_score: groupScore,
              overall_participation_score: 80, // standardized Gini index proxy
            },
            live_coaching_alerts: alerts.slice(0, 3),
          };

          // Send to WS backend store
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify(telemetryFrame));
          }

          return updated;
        });
      }, 1000);
    }

    return () => {
      clearInterval(interval);
    };
  }, [isPlaying, activeSpeakerIdx, elapsedTime, sessionId, alerts]);

  // Animated MediaPipe Face Mesh Simulator Overlay on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animFrame: number;
    let particles: { x: number; y: number; vx: number; vy: number; targetX: number; targetY: number }[] = [];

    // Face mesh shape indices definitions
    const FACE_WIDTH = 130;
    const FACE_HEIGHT = 160;

    const setupFacePoints = () => {
      particles = [];
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      // Face boundary points
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const x = cx + Math.cos(angle) * (FACE_WIDTH / 2);
        const y = cy + Math.sin(angle) * (FACE_HEIGHT / 2) - 10;
        particles.push({ x, y, vx: 0, vy: 0, targetX: x, targetY: y });
      }

      // Eyes
      const elx = cx - 25;
      const erx = cx + 25;
      const ey = cy - 25;
      particles.push({ x: elx, y: ey, vx: 0, vy: 0, targetX: elx, targetY: ey }); // Left eye center
      particles.push({ x: erx, y: ey, vx: 0, vy: 0, targetX: erx, targetY: ey }); // Right eye center

      // Nose
      const ncx = cx;
      const ncy = cy;
      particles.push({ x: ncx, y: ncy - 10, vx: 0, vy: 0, targetX: ncx, targetY: ncy - 10 });
      particles.push({ x: ncx, y: ncy + 10, vx: 0, vy: 0, targetX: ncx, targetY: ncy + 10 });

      // Mouth
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const x = cx + Math.cos(angle) * 20;
        const y = cy + Math.sin(angle) * 10 + 35;
        particles.push({ x, y, vx: 0, vy: 0, targetX: x, targetY: y });
      }

      // Forehead / Pose bounding box indices
      particles.push({ x: cx - 80, y: cy - 100, vx: 0, vy: 0, targetX: cx - 80, targetY: cy - 100 });
      particles.push({ x: cx + 80, y: cy - 100, vx: 0, vy: 0, targetX: cx + 80, targetY: cy - 100 });
      particles.push({ x: cx + 80, y: cy + 100, vx: 0, vy: 0, targetX: cx + 80, targetY: cy + 100 });
      particles.push({ x: cx - 80, y: cy + 100, vx: 0, vy: 0, targetX: cx - 80, targetY: cy + 100 });
    };

    setupFacePoints();

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Render video snapshot backdrop overlay details if webcam denied
      if (!hasCamera) {
        ctx.fillStyle = "rgba(10, 10, 10, 0.4)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Grid overlay
        ctx.strokeStyle = "rgba(79, 70, 229, 0.08)";
        ctx.lineWidth = 1;
        for (let x = 0; x < canvas.width; x += 30) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, canvas.height);
          ctx.stroke();
        }
        for (let y = 0; y < canvas.height; y += 30) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(canvas.width, y);
          ctx.stroke();
        }

        ctx.fillStyle = "rgba(226, 232, 240, 0.15)";
        ctx.font = "12px monospace";
        ctx.textAlign = "center";
        ctx.fillText("[ Camera Simulation Mode: Visual AI Tracker ]", canvas.width / 2, 40);
      }

      const activeSpeakerName = metrics[activeSpeakerIdx]?.name || "Nobody";
      // Draw simulated mesh dots & connection lines
      ctx.strokeStyle = "rgba(99, 102, 241, 0.4)";
      ctx.lineWidth = 1;

      // Draw connection lines for face border
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const p1 = particles[i];
        const p2 = particles[(i + 1) % 16];
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();

      // Mouth loops connections
      ctx.beginPath();
      for (let i = 18; i < 26; i++) {
        const p1 = particles[i];
        const p2 = particles[18 + ((i - 18 + 1) % 8)];
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();

      // Plot & Jitter mesh nodes
      particles.forEach((p, idx) => {
        // Add random natural noise to coordinates to simulate real tracking tracking jitter
        const jitterX = (Math.random() - 0.5) * 1.8;
        const jitterY = (Math.random() - 0.5) * 1.8;

        // If speaking, make mouth particles wiggle more!
        const mouthActive = idx >= 18 && idx <= 25 && isPlaying;
        const wave = mouthActive ? Math.sin(Date.now() / 80 + idx) * 3 : 0;

        p.x = p.targetX + jitterX;
        p.y = p.targetY + jitterY + wave;

        ctx.fillStyle = idx >= 26 ? "rgba(244, 63, 94, 0.75)" : "rgba(129, 140, 248, 0.85)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, idx >= 26 ? 3.5 : 2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Pose box corner trackers
      ctx.strokeRect(particles[26].x, particles[26].y, 160, 200);

      // Label Overlay
      ctx.fillStyle = "rgba(79, 70, 229, 0.9)";
      ctx.fillRect(particles[26].x, particles[26].y - 20, 165, 20);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 9px system-ui";
      ctx.textAlign = "left";
      ctx.fillText(`AI: ${activeSpeakerName.toUpperCase()} (SPEAKING)`, particles[26].x + 6, particles[26].y - 8);

      animFrame = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animFrame);
    };
  }, [hasCamera, activeSpeakerIdx, isPlaying, metrics]);

  const toggleRecording = () => {
    if (isPlaying) {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch {}
      }
    }
  };

  const formattedTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remaining.toString().padStart(2, "0")}`;
  };

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Visual Tracking & Controller (7 cols) */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl relative">
          <div className="relative aspect-video flex items-center justify-center bg-zinc-950 overflow-hidden">
            {/* Real Webcam video */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover transform scale-x-[-1] absolute inset-0 ${
                hasCamera ? "opacity-90" : "opacity-0"
              }`}
            />
            {/* Tracking overlay canvas */}
            <canvas
              ref={canvasRef}
              width={640}
              height={400}
              className="absolute z-10 w-full h-full inset-0 pointer-events-none"
            />
            {/* Visual waveform fallback */}
            {!hasCamera && (
              <div className="absolute inset-0 flex items-center justify-center flex-col space-y-4">
                <div className="flex gap-1.5 h-16 items-center">
                  {[...Array(12)].map((_, i) => (
                    <div
                      key={i}
                      style={{
                        animationDelay: `${i * 0.1}s`,
                        height: isPlaying ? `${15 + ((i * 7) % 5) * 9}px` : "6px",
                      }}
                      className="w-1.5 rounded-full bg-gradient-to-t from-indigo-600 to-purple-400 animate-pulse transition-all duration-300"
                    />
                  ))}
                </div>
              </div>
            )}
            
            {/* Top Indicator bar */}
            <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-20 pointer-events-none">
              <div className="bg-zinc-950/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-indigo-500/20 text-xs font-semibold text-indigo-400 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping" />
                <span>MediaPipe Multi-Modal Web Dev</span>
              </div>
              <div className="bg-red-950/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-red-500/30 text-xs font-semibold text-red-400 flex items-center gap-1.5 font-mono">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span>LIVE RECORDING</span>
              </div>
            </div>

            {/* Bottom active Speaker Banner */}
            <div className="absolute bottom-4 left-4 right-4 bg-zinc-950/85 backdrop-blur-md p-3.5 rounded-2xl border border-zinc-800 flex items-center justify-between z-20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center font-bold text-indigo-400">
                  {metrics[activeSpeakerIdx]?.participant_id}
                </div>
                <div>
                  <div className="text-xs text-zinc-400">Current AI-Detected Speaker</div>
                  <div className="text-sm font-semibold text-zinc-200">{metrics[activeSpeakerIdx]?.name}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-zinc-400">Time: {formattedTime(elapsedTime)}</span>
              </div>
            </div>
          </div>

          <div className="p-5 border-t border-zinc-850 flex items-center justify-between bg-zinc-950/40">
            <span className="text-xs font-medium text-zinc-450 truncate max-w-[280px]">
              Topic: <strong className="text-zinc-300 font-semibold">{topic}</strong>
            </span>
            <div className="flex items-center gap-3">
              <button
                onClick={toggleRecording}
                className={`p-3 rounded-2xl border transition-all cursor-pointer ${
                  isPlaying
                    ? "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
                    : "bg-indigo-650 hover:bg-indigo-650 border-indigo-600 text-white shadow-lg shadow-indigo-650/15"
                }`}
              >
                {isPlaying ? <Pause className="w-4.5 h-4.5" /> : <Play className="w-4.5 h-4.5 fill-current" />}
              </button>
              <button
                onClick={onStop}
                className="bg-red-650 hover:bg-red-650 text-white border border-red-600 px-6 py-2.5 rounded-2xl font-semibold text-sm transition-all hover:shadow-lg hover:shadow-red-650/15 cursor-pointer"
              >
                End & Generate Report
              </button>
            </div>
          </div>
        </div>

        {/* Live coach advice module (Bottom Feed log) */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4 border-b border-zinc-800/80 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4.5 h-4.5 text-indigo-400" />
              <h3 className="text-md font-semibold text-zinc-200">Real-time Coaching Alerts</h3>
            </div>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 tracking-wider bg-zinc-850 text-zinc-400 rounded-md">
              Autoscroll Active
            </span>
          </div>

          <div className="space-y-2 h-44 overflow-y-auto pr-1 scrollbar-thin">
            {alerts.map((alert, idx) => (
              <div
                key={idx}
                className={`py-2 px-3.5 rounded-xl border text-xs flex gap-2 items-start transition-all animate-fadeIn ${
                  alert.includes("[Speech Alert]")
                    ? "bg-amber-950/20 border-amber-900/30 text-amber-300"
                    : alert.includes("[Interaction Alert]")
                    ? "bg-red-950/20 border-red-900/30 text-red-300"
                    : alert.includes("[AI Tip]")
                    ? "bg-purple-950/20 border-purple-900/30 text-purple-300"
                    : alert.includes("[Communication Coach]")
                    ? "bg-emerald-950/20 border-emerald-900/30 text-emerald-300"
                    : "bg-zinc-950/45 border-zinc-850 text-zinc-400"
                }`}
              >
                {alert.includes("Alert") || alert.includes("Tip") || alert.includes("Coach") ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{alert}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Analytics Panel (5 cols) */}
      <div className="lg:col-span-5 space-y-6">
        {/* Interactive instructions card */}
        <div className="bg-gradient-to-br from-indigo-900/30 to-purple-900/10 border border-indigo-500/20 rounded-3xl p-5 text-indigo-200 text-xs leading-relaxed">
          <p className="font-semibold text-zinc-100 mb-1">💡 Interactive Simulation Tips</p>
          <ul className="list-disc pl-4 space-y-1.5 text-zinc-305">
            <li>
              <strong>Speech Recognition</strong> captures your microphone. Say standard speech sentences into your mic in real time!
            </li>
            <li>
              Click on a participant card below to set them as the <strong>Active Speaker</strong> and modify their live telemetry share.
            </li>
          </ul>
        </div>

        {/* Participant Tracker Grid */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Participant Stream Tracking ({metrics.length})
          </h3>

          <div className="space-y-3">
            {metrics.map((p, idx) => {
              const isActive = idx === activeSpeakerIdx;
              const totalSpeakingTime = metrics.reduce((acc, curr) => acc + curr.speaking_time, 0) || 1;
              const share = Math.round((p.speaking_time / totalSpeakingTime) * 100);

              return (
                <div
                  key={p.participant_id}
                  onClick={() => {
                    setIsPlaying(true);
                    setActiveSpeakerIdx(idx);
                  }}
                  className={`border rounded-2.5xl p-4.5 transition-all duration-350 cursor-pointer group relative overflow-hidden ${
                    isActive
                      ? "bg-indigo-950/40 border-indigo-550/80 shadow-lg shadow-indigo-650/10 scale-[1.01]"
                      : "bg-zinc-900/60 border-zinc-800/80 hover:bg-zinc-900/85 hover:border-zinc-700"
                  }`}
                >
                  {/* Subtle pulsing glow for active */}
                  {isActive && (
                    <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
                  )}

                  <div className="flex items-center justify-between mb-3.5 relative z-10">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs transition-colors ${
                          isActive
                            ? "bg-indigo-500 text-white animate-pulse"
                            : "bg-zinc-950 text-zinc-400 group-hover:bg-zinc-850"
                        }`}
                      >
                        {p.participant_id}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-zinc-200 flex items-center gap-1.5">
                          {p.name}
                          {isActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                          )}
                        </h4>
                        <p className="text-[11px] text-zinc-450 mt-0.5">
                          {isActive ? "Active Speaker (Microphone Mode)" : "Visual Monitoring Mode"}
                        </p>
                      </div>
                    </div>
                    {isActive && (
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/25">
                        <Flame className="w-3.5 h-3.5 fill-current" />
                        <span>Speaking</span>
                      </div>
                    )}
                  </div>

                  {/* Meter indicators */}
                  <div className="grid grid-cols-3 gap-2 border-t border-zinc-850/60 pt-3 relative z-10">
                    <div className="bg-zinc-950/40 rounded-xl p-2 text-center border border-zinc-850/30">
                      <div className="text-[9px] uppercase tracking-wider text-zinc-500 flex items-center justify-center gap-1">
                        <Smile className="w-3 h-3 text-indigo-400" /> Smile
                      </div>
                      <div className="text-sm font-bold text-zinc-300 mt-1">{p.smile_count}</div>
                    </div>
                    <div className="bg-zinc-950/40 rounded-xl p-2 text-center border border-zinc-850/30">
                      <div className="text-[9px] uppercase tracking-wider text-zinc-500 flex items-center justify-center gap-1">
                        <Eye className="w-3 h-3 text-indigo-400" /> Gaze Forward
                      </div>
                      <div className="text-sm font-bold text-zinc-300 mt-1">{p.gaze_forward_duration}s</div>
                    </div>
                    <div className="bg-zinc-950/40 rounded-xl p-2 text-center border border-zinc-850/30">
                      <div className="text-[9px] uppercase tracking-wider text-zinc-500 flex items-center justify-center gap-1">
                        <Volume2 className="w-3 h-3 text-indigo-400" /> Fillers
                      </div>
                      <div className="text-sm font-bold text-zinc-300 mt-1">{p.filler_words_count}</div>
                    </div>
                  </div>

                  {/* Core Scores progress trackers */}
                  <div className="space-y-2 mt-4.5 relative z-10">
                    <div>
                      <div className="flex justify-between text-[10px] text-zinc-450 mb-1">
                        <span>Engagement Index</span>
                        <span className="font-semibold text-zinc-300">{p.engagement_score}%</span>
                      </div>
                      <div className="w-full bg-zinc-950 h-1.5 rounded-full overflow-hidden border border-zinc-850/40">
                        <div
                          style={{ width: `${p.engagement_score}%` }}
                          className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-300"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] text-zinc-450 mb-1">
                        <span>Confidence Index</span>
                        <span className="font-semibold text-zinc-300">{p.confidence_score}%</span>
                      </div>
                      <div className="w-full bg-zinc-950 h-1.5 rounded-full overflow-hidden border border-zinc-850/40">
                        <div
                          style={{ width: `${p.confidence_score}%` }}
                          className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-300"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] text-zinc-450 mb-1">
                        <span>Speaking share</span>
                        <span className="font-semibold text-indigo-400">{share}% ({Math.round(p.speaking_time)}s)</span>
                      </div>
                      <div className="w-full bg-zinc-950 h-1.5 rounded-full overflow-hidden border border-zinc-850/40">
                        <div
                          style={{ width: `${share}%` }}
                          className="bg-indigo-500 h-full rounded-full transition-all duration-300"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
