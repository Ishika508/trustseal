"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, ShieldCheck, ShieldAlert, AlertTriangle,
  CheckCircle, XCircle, ChevronDown, ChevronUp,
  Scan, Share2, BookmarkPlus, RefreshCw
} from "lucide-react";
import type { ScanResult, FreshnessResult } from "@/types";
import { scoreColor, scoreBg, scoreLabel, nutritionGradeColor } from "@/lib/utils";
import { ScoreRing } from "@/components/dashboard/ScoreRing";
import { NutritionCard } from "@/components/dashboard/NutritionCard";
import { IngredientsList } from "@/components/dashboard/IngredientsList";
import { FreshnessCard } from "@/components/dashboard/FreshnessCard";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function DashboardPage() {
  const router = useRouter();
  const params = useSearchParams();
  const isProduce = params.get("type") === "produce";

  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [freshnessResult, setFreshnessResult] = useState<FreshnessResult | null>(null);
  const [showIngredients, setShowIngredients] = useState(false);
  const [showNutrition, setShowNutrition] = useState(false);
  const [showOCR, setShowOCR] = useState(false);

  useEffect(() => {
    if (isProduce) {
      const raw = sessionStorage.getItem("ts_freshness_result");
      if (raw) setFreshnessResult(JSON.parse(raw));
    } else {
      const raw = sessionStorage.getItem("ts_scan_result");
      if (raw) setScanResult(JSON.parse(raw));
    }
  }, [isProduce]);

  if (!scanResult && !freshnessResult) {
    return (
      <div className="page-container items-center justify-center gap-4">
        <p className="text-base" style={{ color: "var(--text-muted)" }}>No scan result found.</p>
        <button onClick={() => router.push("/")} className="btn-primary">
          <Scan size={16} /> Start Scanning
        </button>
      </div>
    );
  }

  if (isProduce && freshnessResult) {
    return <ProduceDashboard result={freshnessResult} onBack={() => router.back()} onScanAgain={() => router.push("/scan?category=produce")} />;
  }

  if (!scanResult) return null;

  const { product, trust, health, overall_score } = scanResult;
  const safeProduct = {
    ...product,
    ingredients: Array.isArray(product?.ingredients) ? product.ingredients : [],
    nutrition_facts: product?.nutrition_facts ?? {},
  };
  const safeTrust = {
    ...trust,
    trust_flags: Array.isArray(trust?.trust_flags) ? trust.trust_flags : [],
    trust_indicators: Array.isArray(trust?.trust_indicators) ? trust.trust_indicators : [],
  };
  const safeHealth = {
    ...health,
    warnings: Array.isArray(health?.warnings) ? health.warnings : [],
    positives: Array.isArray(health?.positives) ? health.positives : [],
  };
  const overallLabel = scoreLabel(overall_score);

  const isSafe = overall_score >= 65 && !safeTrust.is_suspicious && !safeTrust.is_expired;

  return (
    <div className="page-container" style={{ background: "var(--bg)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-10 pb-2">
        <button onClick={() => router.back()}
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: "var(--bg-muted)", border: "1px solid var(--border)" }}>
          <ArrowLeft size={16} style={{ color: "var(--text)" }} />
        </button>
        <span className="font-display font-700 text-base" style={{ color: "var(--text)" }}>Scan Result</span>
        <ThemeToggle />
      </div>

      <div className="flex-1 overflow-y-auto pb-24 px-4 space-y-4 mt-2">

        {/* Hero Score Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="card relative overflow-hidden">
          {/* Background gradient */}
          <div className="absolute inset-0 opacity-[0.06]"
            style={{ background: `radial-gradient(circle at 70% 50%, ${isSafe ? "#22a05e" : "#ef4444"}, transparent 70%)` }} />

          <div className="flex items-center gap-4">
            {/* Score Ring */}
            <ScoreRing score={overall_score} size={90} />

            <div className="flex-1 min-w-0">
              <div className="flex items-start gap-2 mb-1">
                {isSafe
                  ? <ShieldCheck size={18} style={{ color: "var(--brand)" }} className="flex-shrink-0 mt-0.5" />
                  : <ShieldAlert size={18} className="text-danger-500 flex-shrink-0 mt-0.5" />
                }
                <span className={`font-display font-700 text-base ${isSafe ? "text-brand-500" : "text-danger-500"}`}>
                  {overallLabel}
                </span>
              </div>
              <h2 className="font-display font-700 text-xl leading-tight truncate" style={{ color: "var(--text)" }}>
                {safeProduct.name || "Unknown Product"}
              </h2>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                {safeProduct.brand || "Unknown Brand"}
              </p>
              {safeProduct.nutrition_grade && (
                <span className={`inline-block mt-1.5 text-xs font-700 px-2 py-0.5 rounded-lg ${nutritionGradeColor(safeProduct.nutrition_grade)}`}>
                  Nutri-Grade {safeProduct.nutrition_grade}
                </span>
              )}
            </div>

            {/* Product image */}
            {safeProduct.image_url && (
              <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 border"
                style={{ borderColor: "var(--border)" }}>
                <img src={safeProduct.image_url} alt={safeProduct.name} className="w-full h-full object-contain" />
              </div>
            )}
          </div>
        </motion.div>

        {/* Trust + Health scores row */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="grid grid-cols-2 gap-3">
          <div className="card text-center">
            <p className="text-xs font-600 uppercase tracking-wide mb-2" style={{ color: "var(--text-faint)" }}>Trust Score</p>
            <p className={`font-display font-800 text-3xl ${scoreColor(safeTrust.trust_score)}`}>
              {safeTrust.trust_score}<span className="text-base font-500">/100</span>
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{scoreLabel(safeTrust.trust_score)}</p>
          </div>
          <div className="card text-center">
            <p className="text-xs font-600 uppercase tracking-wide mb-2" style={{ color: "var(--text-faint)" }}>Health Score</p>
            <p className={`font-display font-800 text-3xl ${scoreColor(safeHealth.health_score)}`}>
              {safeHealth.health_score}<span className="text-base font-500">/100</span>
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{scoreLabel(safeHealth.health_score)}</p>
          </div>
        </motion.div>

        {/* Key verification flags */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="card space-y-2.5">
          <p className="font-display font-700 text-sm mb-3" style={{ color: "var(--text)" }}>Verification</p>
          <VerificationRow label="FSSAI Number" ok={safeTrust.fssai_detected} detail={safeTrust.fssai_number} />
          <VerificationRow label="Expiry Date" ok={!safeTrust.is_expired && !!safeTrust.expiry_date} detail={safeTrust.expiry_date} danger={safeTrust.is_expired} />
          <VerificationRow label="Product Identified" ok={!!safeProduct.name && safeProduct.name !== "Unknown Product"} detail={safeProduct.name} />
          <VerificationRow label="Not Suspicious" ok={!safeTrust.is_suspicious} danger={safeTrust.is_suspicious} />
        </motion.div>

        {/* Health warnings */}
        {(safeHealth.warnings.length > 0 || safeHealth.positives.length > 0) && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="card space-y-2">
            <p className="font-display font-700 text-sm mb-3" style={{ color: "var(--text)" }}>Health Analysis</p>
            {safeHealth.warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 text-sm py-1">
                <AlertTriangle size={14} className="text-warn-500 flex-shrink-0 mt-0.5" />
                <span style={{ color: "var(--text)" }}>{w}</span>
              </div>
            ))}
            {safeHealth.positives.map((p, i) => (
              <div key={i} className="flex items-start gap-2 text-sm py-1">
                <CheckCircle size={14} className="text-brand-500 flex-shrink-0 mt-0.5" />
                <span style={{ color: "var(--text)" }}>{p}</span>
              </div>
            ))}
            {safeHealth.recommendation && (
              <div className="mt-3 px-3 py-2.5 rounded-xl text-sm"
                style={{ background: "var(--bg-muted)", color: "var(--text-muted)" }}>
                💡 {safeHealth.recommendation}
              </div>
            )}
          </motion.div>
        )}

        {/* Trust indicators */}
        {(safeTrust.trust_flags.length > 0 || safeTrust.trust_indicators.length > 0) && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="card space-y-2">
            <p className="font-display font-700 text-sm mb-3" style={{ color: "var(--text)" }}>Trust Details</p>
            {safeTrust.trust_indicators.map((t, i) => (
              <p key={i} className="text-sm" style={{ color: "var(--text)" }}>{t}</p>
            ))}
            {safeTrust.trust_flags.map((f, i) => (
              <p key={i} className="text-sm text-warn-500">{f}</p>
            ))}
          </motion.div>
        )}

        {/* Nutrition card */}
        {safeProduct.nutrition_facts && Object.keys(safeProduct.nutrition_facts).length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <button onClick={() => setShowNutrition(!showNutrition)}
              className="w-full card flex items-center justify-between">
              <span className="font-display font-700 text-sm" style={{ color: "var(--text)" }}>Nutrition Facts</span>
              {showNutrition ? <ChevronUp size={16} style={{ color: "var(--text-muted)" }} /> : <ChevronDown size={16} style={{ color: "var(--text-muted)" }} />}
            </button>
            <AnimatePresence>
              {showNutrition && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  <NutritionCard facts={safeProduct.nutrition_facts} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Ingredients */}
        {safeProduct.ingredients.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
            <button onClick={() => setShowIngredients(!showIngredients)}
              className="w-full card flex items-center justify-between">
              <span className="font-display font-700 text-sm" style={{ color: "var(--text)" }}>
                Ingredients ({safeProduct.ingredients.length})
              </span>
              {showIngredients ? <ChevronUp size={16} style={{ color: "var(--text-muted)" }} /> : <ChevronDown size={16} style={{ color: "var(--text-muted)" }} />}
            </button>
            <AnimatePresence>
              {showIngredients && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  <IngredientsList ingredients={safeProduct.ingredients} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Raw OCR */}
        {scanResult.ocr_extracted?.raw_text && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <button onClick={() => setShowOCR(!showOCR)}
              className="w-full card flex items-center justify-between">
              <span className="font-display font-700 text-sm" style={{ color: "var(--text)" }}>OCR Raw Text</span>
              {showOCR ? <ChevronUp size={16} style={{ color: "var(--text-muted)" }} /> : <ChevronDown size={16} style={{ color: "var(--text-muted)" }} />}
            </button>
            <AnimatePresence>
              {showOCR && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  className="card mt-1 font-mono text-xs leading-relaxed overflow-auto max-h-48"
                  style={{ color: "var(--text-muted)", whiteSpace: "pre-wrap" }}>
                  {String(scanResult.ocr_extracted.raw_text)}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="fixed bottom-0 left-50% max-w-md w-full px-4 pb-6 pt-3"
        style={{ background: "linear-gradient(to top, var(--bg) 75%, transparent)", left: "50%", transform: "translateX(-50%)" }}>
        <div className="flex gap-3">
          <button onClick={() => router.push("/scan")} className="btn-secondary flex-1 py-3.5">
            <RefreshCw size={16} /> Scan Again
          </button>
          <button onClick={() => router.push("/history")} className="btn-primary flex-1 py-3.5">
            <BookmarkPlus size={16} /> History
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---- Verification Row ---- */
function VerificationRow({ label, ok, detail, danger }: { label: string; ok: boolean; detail?: string; danger?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      {ok ? <CheckCircle size={16} className="text-brand-500 flex-shrink-0" />
           : danger ? <XCircle size={16} className="text-danger-500 flex-shrink-0" />
                    : <AlertTriangle size={16} className="text-warn-500 flex-shrink-0" />}
      <div className="flex-1 min-w-0">
        <span className="text-sm font-500" style={{ color: "var(--text)" }}>{label}</span>
        {detail && <span className="text-xs ml-2 font-mono" style={{ color: "var(--text-muted)" }}>{detail}</span>}
      </div>
      <span className={`text-xs font-600 ${ok ? "text-brand-500" : danger ? "text-danger-500" : "text-warn-500"}`}>
        {ok ? "✓ OK" : danger ? "✗ FAIL" : "— N/A"}
      </span>
    </div>
  );
}

/* ---- Produce Dashboard ---- */
function ProduceDashboard({ result, onBack, onScanAgain }: { result: FreshnessResult; onBack: () => void; onScanAgain: () => void }) {
  const score = result.freshness_score;
  return (
    <div className="page-container" style={{ background: "var(--bg)" }}>
      <div className="flex items-center justify-between px-4 pt-10 pb-2">
        <button onClick={onBack} className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: "var(--bg-muted)", border: "1px solid var(--border)" }}>
          <ArrowLeft size={16} style={{ color: "var(--text)" }} />
        </button>
        <span className="font-display font-700 text-base" style={{ color: "var(--text)" }}>Freshness Check</span>
        <ThemeToggle />
      </div>

      <div className="flex-1 overflow-y-auto pb-24 px-4 space-y-4 mt-2">
        <FreshnessCard result={result} />

        {/* Recommendation */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="card">
          <p className="font-display font-700 text-sm mb-2" style={{ color: "var(--text)" }}>Recommendation</p>
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{result.recommendation}</p>
        </motion.div>

        {/* Color analysis details */}
        {result.color_analysis && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="card">
            <p className="font-display font-700 text-sm mb-3" style={{ color: "var(--text)" }}>Colour Analysis</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Saturation", value: Math.round(result.color_analysis.saturation_mean), max: 255 },
                { label: "Brightness", value: Math.round(result.color_analysis.brightness_mean), max: 255 },
                { label: "Brown Ratio", value: Math.round((result.color_analysis.brown_ratio || 0) * 100), max: 100, suffix: "%" },
                { label: "Uniformity", value: Math.round((result.color_analysis.color_uniformity || 0) * 100), max: 100, suffix: "%" },
              ].map((m) => (
                <div key={m.label}>
                  <p className="text-xs mb-1" style={{ color: "var(--text-muted)" }}>{m.label}</p>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
                    <div className="h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, (m.value / m.max) * 100)}%`, background: "var(--brand)" }} />
                  </div>
                  <p className="text-xs mt-0.5 font-mono" style={{ color: "var(--text)" }}>{m.value}{m.suffix || ""}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      <div className="fixed bottom-0 max-w-md w-full px-4 pb-6 pt-3"
        style={{ background: "linear-gradient(to top, var(--bg) 75%, transparent)", left: "50%", transform: "translateX(-50%)" }}>
        <button onClick={onScanAgain} className="btn-primary w-full py-3.5">
          <RefreshCw size={16} /> Scan Another
        </button>
      </div>
    </div>
  );
}
