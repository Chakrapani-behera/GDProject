"use client";

import React, { useEffect, useState } from "react";
import { AIReport } from "../types";
import {
  Sparkles,
  TrendingUp,
  CheckCircle,
  XCircle,
  TrendingDown,
  Clock,
  ArrowRight,
  RefreshCw,
  Trophy,
} from "lucide-react";

interface ReportViewProps {
  sessionId: string;
  onRestart: () => void;
}

export function ReportView({ sessionId, onRestart }: ReportViewProps) {
  const [report, setReport] = useState<AIReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchReport() {
      try {
        const res = await fetch(`http://localhost:8000/api/sessions/${sessionId}/report`);
        if (!res.ok) {
          throw new Error(`Report HTTP Error: ${res.status}`);
        }
        const data = (await res.json()) as AIReport;
        setReport(data);
      } catch (err) {
        console.error("Error fetching report:", err);
        setError("Failed to fetch report from server. Please verify backend is running.");
      } finally {
        setLoading(false);
      }
    }

    fetchReport();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center py-20 space-y-4">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-indigo-500/25 border-t-indigo-500 rounded-full animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
          </div>
        </div>
        <div className="text-center">
          <h3 className="text-lg font-semibold text-zinc-200">Refining AI Metrics</h3>
          <p className="text-xs text-zinc-400 mt-1">Calling DeepMinds LLM analyzer engine...</p>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="w-full max-w-lg mx-auto bg-zinc-900 border border-zinc-800 rounded-3xl p-8 text-center space-y-6">
        <div className="w-14 h-14 bg-red-950/30 text-red-400 border border-red-900/35 rounded-2xl flex items-center justify-center mx-auto">
          <XCircle className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-zinc-200">Report Unavailable</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {error || "Could not find target session report. The session telemetry record may have expired."}
          </p>
        </div>
        <button
          onClick={onRestart}
          className="bg-zinc-800 hover:bg-zinc-700 text-zinc-250 border border-zinc-750 px-6 py-2.5 rounded-2xl font-semibold text-sm transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>New Session</span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 animate-fadeIn">
      {/* Top Banner Cover */}
      <div className="bg-zinc-900 border border-zinc-850 rounded-3xl p-6.5 relative overflow-hidden shadow-xl">
        <div className="absolute -top-32 -right-32 w-72 h-72 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-full blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-mono px-2.5 py-1 tracking-wider bg-indigo-550/10 text-indigo-400 rounded-full border border-indigo-520/20 font-semibold">
                AI Coach Assessment
              </span>
              <span className="text-[10px] uppercase font-mono px-2.5 py-1 tracking-wider bg-zinc-850 text-zinc-400 rounded-full">
                ID: {report.session_id}
              </span>
            </div>
            <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-zinc-100 to-zinc-400">
              Evaluation Performance Report
            </h2>
            <p className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Checked on {new Date(report.generated_at).toLocaleString()}
            </p>
          </div>
          <button
            onClick={onRestart}
            className="shrink-0 bg-gradient-to-r from-indigo-650 to-purple-650 hover:from-indigo-600 hover:to-purple-600 text-white font-semibold px-5 py-3 rounded-2xl shadow-lg shadow-indigo-650/15 hover:shadow-indigo-650/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer text-xs"
          >
            <RefreshCw className="w-4.5 h-4.5" />
            <span>Conduct New Session</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Core Strengths & Weaknesses (7 Columns) */}
        <div className="md:col-span-7 space-y-6">
          {/* Strengths Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6.5 shadow-lg">
            <h3 className="text-sm font-bold text-zinc-200 mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-400" />
              <span>Core Discussion Strengths</span>
            </h3>
            <ul className="space-y-3">
              {report.strengths.map((str, idx) => (
                <li
                  key={idx}
                  className="bg-emerald-950/10 border border-emerald-900/25 rounded-2xl p-4 text-xs text-emerald-300/90 leading-relaxed flex items-start gap-3"
                >
                  <Trophy className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                  <span>{str}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Weaknesses Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6.5 shadow-lg">
            <h3 className="text-sm font-bold text-zinc-200 mb-4 flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-amber-400" />
              <span>Areas for Better Practice</span>
            </h3>
            <ul className="space-y-3">
              {report.weaknesses.map((weak, idx) => (
                <li
                  key={idx}
                  className="bg-amber-950/10 border border-amber-900/25 rounded-2xl p-4 text-xs text-amber-350/90 leading-relaxed flex items-start gap-3"
                >
                  <TrendingDown className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                  <span>{weak}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Custom Visualizations (5 Columns) */}
        <div className="md:col-span-5 space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6.5 shadow-lg">
            <h3 className="text-sm font-bold text-zinc-250 mb-5 flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5 text-indigo-400" />
              <span>Performance Distributions</span>
            </h3>

            {/* Speaking Share custom SVG mockup */}
            <div className="space-y-5">
              <div>
                <h4 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-3">
                  Speaking Share Allocation
                </h4>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs text-zinc-350">Participant Balance</span>
                  <span className="text-xs font-semibold text-indigo-400">82/100 Balanced</span>
                </div>
                <div className="h-3 w-full bg-zinc-950 rounded-full border border-zinc-850 overflow-hidden flex">
                  <div style={{ width: "45%" }} className="bg-indigo-500 h-full" title="Alice - 45%" />
                  <div style={{ width: "35%" }} className="bg-purple-550 h-full border-l border-zinc-900" title="Bob - 35%" />
                  <div style={{ width: "20%" }} className="bg-teal-450 h-full border-l border-zinc-900" title="Charlie - 20%" />
                </div>
                <div className="flex justify-between text-[10px] text-zinc-500 mt-2">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-indigo-500 rounded-full" /> Alice (45%)</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-purple-550 rounded-full" /> Bob (35%)</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-teal-455 rounded-full" /> Charlie (20%)</span>
                </div>
              </div>

              {/* Gaze eye contact distribution */}
              <div className="border-t border-zinc-850/60 pt-4">
                <h4 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-3">
                  Gaze & Engagement Time
                </h4>
                <div className="space-y-2">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-350">
                      <span>Alice</span>
                      <span className="font-medium text-zinc-300">85s (Avg)</span>
                    </div>
                    <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden">
                      <div style={{ width: "80%" }} className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-350">
                      <span>Bob</span>
                      <span className="font-medium text-zinc-300">72s (Avg)</span>
                    </div>
                    <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden">
                      <div style={{ width: "65%" }} className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-350">
                      <span>Charlie</span>
                      <span className="font-medium text-zinc-300">45s (Avg)</span>
                    </div>
                    <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden">
                      <div style={{ width: "40%" }} className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quantitative Analytics Panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6.5 shadow-sm space-y-2.5">
          <span className="text-[10px] uppercase font-mono px-2.5 py-1 tracking-wider bg-orange-950/20 text-orange-400 rounded-full border border-orange-920/10 font-bold">
            Leadership
          </span>
          <h4 className="text-sm font-bold text-zinc-200">Role & Transition Analytics</h4>
          <p className="text-xs text-zinc-400 leading-relaxed font-sans">{report.leadership_analytics}</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6.5 shadow-sm space-y-2.5">
          <span className="text-[10px] uppercase font-mono px-2.5 py-1 tracking-wider bg-blue-950/20 text-blue-400 rounded-full border border-blue-920/10 font-bold">
            Participation
          </span>
          <h4 className="text-sm font-bold text-zinc-200">Interaction & Gini Index</h4>
          <p className="text-xs text-zinc-400 leading-relaxed font-sans">{report.participation_analytics}</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6.5 shadow-sm space-y-2.5">
          <span className="text-[10px] uppercase font-mono px-2.5 py-1 tracking-wider bg-purple-950/20 text-purple-400 rounded-full border border-purple-920/10 font-bold">
            Communication
          </span>
          <h4 className="text-sm font-bold text-zinc-200">Linguistic Pace & Fillers</h4>
          <p className="text-xs text-zinc-400 leading-relaxed font-sans">{report.communication_analytics}</p>
        </div>
      </div>

      {/* Recommendations & Action Plan (Full-Width) */}
      <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 rounded-3xl p-8 shadow-sm space-y-6">
        <h3 className="text-md font-bold text-zinc-200 pb-3 border-b border-zinc-800/80 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
          <span>Tailored Improvement Strategy</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Suggestions */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-zinc-350 uppercase tracking-widest flex items-center gap-1.5">
              Suggestions Overview
            </h4>
            <ul className="space-y-3">
              {report.suggestions.map((suggestion, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-zinc-400 leading-relaxed">
                  <ArrowRight className="w-4.5 h-4.5 shrink-0 text-indigo-455 mt-0.5" />
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Action Plan */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-zinc-350 uppercase tracking-widest flex items-center gap-1.5">
              Recommended Action Plan
            </h4>
            <div className="space-y-3">
              {report.action_plan.map((action, idx) => (
                <div
                  key={idx}
                  className="bg-zinc-900 border border-zinc-850 hover:border-zinc-800 rounded-2xl p-4 flex gap-3.5 items-start text-xs text-zinc-350 transition-colors"
                >
                  <div className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/15 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <span className="leading-relaxed">{action}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
