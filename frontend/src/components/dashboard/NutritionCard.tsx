"use client";
import type { NutritionFacts } from "@/types";

interface Props {
  facts: NutritionFacts;
}

const NUTRITION_ROWS: { key: keyof NutritionFacts; label: string; unit: string; warn?: number; good?: number }[] = [
  { key: "energy",        label: "Energy",        unit: "kcal", warn: 400 },
  { key: "protein",       label: "Protein",       unit: "g",    good: 10 },
  { key: "carbohydrates", label: "Carbohydrates", unit: "g",    warn: 60 },
  { key: "fat",           label: "Total Fat",     unit: "g",    warn: 17.5 },
  { key: "sugar",         label: "Sugars",        unit: "g",    warn: 12 },
  { key: "sodium",        label: "Sodium",        unit: "mg",   warn: 600 },
  { key: "fiber",         label: "Fibre",         unit: "g",    good: 3 },
  { key: "salt",          label: "Salt",          unit: "g",    warn: 1.5 },
];

export function NutritionCard({ facts }: Props) {
  return (
    <div className="card mt-1 space-y-1">
      <p className="text-xs" style={{ color: "var(--text-faint)" }}>Per 100g / 100ml</p>
      <div className="divide-y" style={{ borderColor: "var(--border)" }}>
        {NUTRITION_ROWS.filter((r) => facts[r.key] !== undefined && facts[r.key] !== null).map((row) => {
          const val = facts[row.key] as number;
          const isHigh = row.warn !== undefined && val > row.warn;
          const isGood = row.good !== undefined && val >= row.good;
          return (
            <div key={row.key} className="flex items-center justify-between py-2">
              <span className="text-sm" style={{ color: "var(--text)" }}>{row.label}</span>
              <div className="flex items-center gap-1.5">
                <span className="font-display font-700 text-sm" style={{ color: "var(--text)" }}>
                  {val}{row.unit}
                </span>
                {isHigh && <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-orange-100 text-orange-600 font-600 dark:bg-orange-900/20 dark:text-orange-400">HIGH</span>}
                {isGood && <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-green-100 text-green-600 font-600 dark:bg-green-900/20 dark:text-green-400">GOOD</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
