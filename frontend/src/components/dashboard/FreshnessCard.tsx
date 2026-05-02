"use client";
import { motion } from "framer-motion";
import { ScoreRing } from "./ScoreRing";
import type { FreshnessResult } from "@/types";

interface Props {
  result: FreshnessResult;
}

const LABEL_EMOJI: Record<string, string> = {
  "Very Fresh": "🌟",
  "Fresh": "✅",
  "Acceptable": "🟡",
  "Aging": "🟠",
  "Poor Quality": "🔴",
};

export function FreshnessCard({ result }: Props) {
  const emoji = LABEL_EMOJI[result.freshness_label] || "❓";

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card">
      <div className="flex items-center gap-4">
        <ScoreRing score={result.freshness_score} size={90} label="fresh" />

        <div className="flex-1">
          <div className="text-2xl mb-1">{emoji}</div>
          <h2 className="font-display font-800 text-xl" style={{ color: "var(--text)" }}>
            {result.freshness_label}
          </h2>
          <p className="text-sm capitalize" style={{ color: "var(--text-muted)" }}>
            {result.produce_type}
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-600"
            style={{ background: "var(--bg-muted)", color: "var(--text-muted)", border: "1px solid var(--border)" }}>
            🍃 Ripeness: {result.ripeness}
          </div>
        </div>
      </div>

      {/* Surface damage indicator */}
      {result.surface_analysis && (
        <div className="mt-4 flex items-center gap-2 text-sm"
          style={{ color: result.surface_analysis.has_visible_damage ? "#f59e0b" : "var(--brand)" }}>
          {result.surface_analysis.has_visible_damage
            ? "⚠️ Some surface damage detected"
            : "✅ No significant surface damage"}
        </div>
      )}
    </motion.div>
  );
}
