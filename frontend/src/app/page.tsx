"use client";

import React, { useState } from "react";
import { SetupView } from "../components/SetupView";
import { LiveView } from "../components/LiveView";
import { ReportView } from "../components/ReportView";
import { Sparkles, Brain, Code, Cpu, Award } from "lucide-react";

export default function Home() {
  const [viewState, setViewState] = useState<"setup" | "live" | "reporting">("setup");
  const [sessionId, setSessionId] = useState("");
  const [topic, setTopic] = useState("");
  const [participants, setParticipants] = useState<string[]>([]);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStartSession = async (
    sId: string,
    people: string[],
    discussionTopic: string
  ) => {
    setIsStarting(true);
    setError(null);
    try {
      const res = await fetch("http://localhost:8000/api/sessions/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          session_id: sId,
          participants: people,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Server started session with error: ${res.status}`);
      }

      setSessionId(sId);
      setParticipants(people);
      setTopic(discussionTopic);
      setViewState("live");
    } catch (err) {
      console.error("Failed to start session:", err);
      const errMsg = err instanceof Error ? err.message : String(err);
      setError(errMsg || "Failed to connect to the backend server. Make sure it's running.");
    } finally {
      setIsStarting(false);
    }
  };

  const handleStopSession = async () => {
    try {
      const res = await fetch(`http://localhost:8000/api/sessions/${sessionId}/stop`, {
        method: "POST",
      });

      if (!res.ok) {
        throw new Error(`Stopping session failed: ${res.status}`);
      }

      setViewState("reporting");
    } catch (err) {
      console.error("Failed to stop session:", err);
      // Even if network fails, transition so user can view fallback report
      setViewState("reporting");
    }
  };

  const handleRestart = () => {
    setSessionId("");
    setParticipants([]);
    setTopic("");
    setViewState("setup");
    setError(null);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Dynamic colorful background ambient mesh */}
      <div className="absolute top-0 inset-x-0 h-[500px] bg-gradient-to-b from-indigo-950/20 via-transparent to-transparent pointer-events-none" />
      
      {/* Header */}
      <header className="sticky top-0 z-50 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-900/80 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3 select-none">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 via-indigo-650 to-purple-650 flex items-center justify-center shadow-lg shadow-indigo-650/15">
            <Brain className="w-5.5 h-5.5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold tracking-tight text-sm text-zinc-100">GD Mentor AI</span>
              <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 tracking-wider bg-zinc-900 text-zinc-400 rounded-md border border-zinc-800">
                MVP
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 font-medium">Group Discussion Analytics & Analytics Hub</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-550 border border-zinc-900 rounded-full px-3.5 py-1.5 bg-zinc-950/40">
            <Cpu className="w-3.5 h-3.5 text-indigo-400" />
            <span>OpenCV Pose & Speech Mesh active</span>
          </div>
          <a
            href="http://localhost:8000/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-zinc-350 hover:text-zinc-100 px-3 py-1.5 rounded-lg border border-zinc-900 hover:border-zinc-800 bg-zinc-950/20 hover:bg-zinc-900/40 transition-colors"
          >
            API Docs
          </a>
        </div>
      </header>

      {/* Main Core Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 flex flex-col justify-center relative">
        {error && viewState === "setup" && (
          <div className="w-full max-w-xl mx-auto mb-6 bg-red-950/10 border border-red-900/30 text-red-400 p-4 rounded-2.5xl text-xs flex items-start gap-3">
            <Code className="w-4.5 h-4.5 shrink-0 mt-0.5 text-red-500" />
            <div>
              <p className="font-semibold text-zinc-200 mb-1">Backend Connection Error</p>
              <p className="opacity-90">{error}</p>
              <p className="mt-2 text-[10px] text-zinc-550">
                Please make sure the FastAPI server is running. (e.g. <code>uvicorn main:app --reload</code> in backend folder)
              </p>
            </div>
          </div>
        )}

        {viewState === "setup" && (
          <SetupView onSubmit={handleStartSession} isStarting={isStarting} />
        )}

        {viewState === "live" && (
          <LiveView
            sessionId={sessionId}
            participants={participants}
            topic={topic}
            onStop={handleStopSession}
          />
        )}

        {viewState === "reporting" && (
          <ReportView sessionId={sessionId} onRestart={handleRestart} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-950 bg-zinc-950/30 py-6 px-6 text-center text-xs text-zinc-650">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 GD Mentor AI. Hackathon Edition.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Open Source Tech</span>
            <span className="hidden sm:inline text-zinc-800">|</span>
            <span className="flex items-center gap-1"><Award className="w-3.5 h-3.5 text-indigo-400" /> Real-time Analytics</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
