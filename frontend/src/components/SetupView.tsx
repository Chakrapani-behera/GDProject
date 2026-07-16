"use client";

import React, { useState } from "react";
import { Users, AlertCircle, Plus, Trash2, Play, Sparkles } from "lucide-react";

interface SetupViewProps {
  onSubmit: (sessionId: string, participants: string[], topic: string) => void;
  isStarting: boolean;
}

const PRESET_TOPICS = [
  "Ethics of Artificial Intelligence in Healthcare",
  "Is the Remote Work Revolution Sustainable?",
  "Universal Basic Income: Solution to Automation?",
  "Should Social Media Platforms Be Held Liable for Fake News?",
];

export function SetupView({ onSubmit, isStarting }: SetupViewProps) {
  const [topic, setTopic] = useState(PRESET_TOPICS[0]);
  const [sessionId, setSessionId] = useState(
    () => `gd-${Math.random().toString(36).substring(2, 8)}`
  );
  const [participants, setParticipants] = useState<string[]>([
    "Alice (Lead Open)",
    "Bob (Analytical)",
    "Charlie (Inquisitive)",
  ]);
  const [newParticipant, setNewParticipant] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleAddParticipant = () => {
    if (!newParticipant.trim()) return;
    if (participants.includes(newParticipant.trim())) {
      setError("Participant name must be unique.");
      return;
    }
    setParticipants([...participants, newParticipant.trim()]);
    setNewParticipant("");
    setError(null);
  };

  const handleRemoveParticipant = (index: number) => {
    if (participants.length <= 2) {
      setError("A group discussion requires at least 2 participants.");
      return;
    }
    setParticipants(participants.filter((_, i) => i !== index));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError("Please specify a discussion topic.");
      return;
    }
    if (participants.length < 2) {
      setError("A group discussion requires at least 2 participants.");
      return;
    }
    onSubmit(sessionId, participants, topic);
  };

  return (
    <div className="w-full max-w-xl mx-auto bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
      {/* Decorative Glows */}
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center gap-3 mb-6">
        <div className="bg-indigo-500/10 text-indigo-400 p-2.5 rounded-2xl border border-indigo-500/20">
          <Sparkles className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-zinc-100 to-zinc-400">
            Start GD Mentoring
          </h2>
          <p className="text-sm text-zinc-400">Configure parameters for group analysis</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
        {/* Session ID */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Session Identifier
          </label>
          <input
            type="text"
            required
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
            className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-200 outline-none focus:border-indigo-500/50 transition-colors placeholder:text-zinc-600 font-mono text-sm"
            placeholder="e.g., gd-session-101"
          />
        </div>

        {/* Discussion Topic */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Discussion Topic
          </label>
          <input
            type="text"
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-200 outline-none focus:border-indigo-500/50 transition-colors placeholder:text-zinc-600 text-sm"
            placeholder="E.g. The impact of blockchain on digital banking..."
          />
          <div className="flex flex-wrap gap-2 pt-1.5">
            {PRESET_TOPICS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTopic(preset)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                  topic === preset
                    ? "bg-indigo-500/10 text-indigo-300 border-indigo-500/30"
                    : "bg-zinc-950/30 text-zinc-500 border-zinc-800 hover:border-zinc-700 hover:text-zinc-300"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Participants Setup */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Participants ({participants.length})
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newParticipant}
              onChange={(e) => setNewParticipant(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddParticipant();
                }
              }}
              className="flex-1 bg-zinc-950/60 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-200 outline-none focus:border-indigo-500/50 transition-colors placeholder:text-zinc-600 text-sm"
              placeholder="Attendee display name..."
            />
            <button
              type="button"
              onClick={handleAddParticipant}
              className="bg-zinc-850 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-350 hover:text-zinc-200 p-3 rounded-xl transition-all flex items-center justify-center shrink-0"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="bg-zinc-950/35 border border-zinc-850 rounded-xl p-3 max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin">
            {participants.map((person, index) => (
              <div
                key={index}
                className="flex items-center justify-between bg-zinc-900/60 border border-zinc-850/80 rounded-lg px-3 py-2 text-sm text-zinc-300 group"
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-zinc-500" />
                  <span>{person}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveParticipant(index)}
                  className="text-zinc-650 hover:text-red-400 p-1 rounded-md hover:bg-red-500/10 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-center gap-2 bg-red-950/20 border border-red-900/30 text-red-400 p-3.5 rounded-xl text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={isStarting}
          className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-indigo-650/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-4 cursor-pointer"
        >
          <Play className="w-4.5 h-4.5 fill-current" />
          <span>{isStarting ? "Initializing..." : "Begin Session Analysis"}</span>
        </button>
      </form>
    </div>
  );
}
