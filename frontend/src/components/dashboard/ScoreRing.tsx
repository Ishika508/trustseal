"use client";
import { useEffect, useState } from "react";
import { scoreColor } from "@/lib/utils";

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function ScoreRing({ score, size = 80, strokeWidth = 7, label }: ScoreRingProps) {
  const [animated, setAnimated] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(score), 100);
    return () => clearTimeout(timer);
  }, [score]);

  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animated / 100) * circumference;

  // Colour based on score
  const strokeColor =
    score >= 75 ? "#22a05e" :
    score >= 50 ? "#f59e0b" :
    "#ef4444";

  const textColor =
    score >= 75 ? "#22a05e" :
    score >= 50 ? "#f59e0b" :
    "#ef4444";

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={strokeWidth}
        />
        {/* Fill */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      {/* Score text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display font-800 leading-none" style={{ fontSize: size * 0.24, color: textColor }}>
          {Math.round(score)}
        </span>
        <span className="font-500 leading-none" style={{ fontSize: size * 0.13, color: "var(--text-faint)", marginTop: 1 }}>
          {label || "/100"}
        </span>
      </div>
    </div>
  );
}
