"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ShieldCheck, Scan, Apple, History, ChevronRight, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function HomePage() {
  const router = useRouter();
  const { ensureAuth, loading } = useAuth();
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    ensureAuth();
    const stored = localStorage.getItem("ts_health_profile");
    setHasProfile(!!stored);
  }, [ensureAuth]);

  const handleStart = (category: "grocery" | "produce") => {
    if (!hasProfile) {
      router.push(`/onboarding?category=${category}`);
    } else {
      router.push(`/scan?category=${category}`);
    }
  };

  if (loading) {
    return (
      <div className="page-container items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="page-container pb-8">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-12 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center">
            <ShieldCheck size={16} className="text-white" />
          </div>
          <span className="font-display font-700 text-lg" style={{ color: "var(--text)" }}>
            TrustSeal
          </span>
        </div>
        <ThemeToggle />
      </div>

      {/* Hero */}
      <div className="px-5 pt-8 pb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-500 mb-4"
            style={{ background: "var(--bg-muted)", color: "var(--brand)", border: "1px solid var(--border)" }}>
            <Sparkles size={11} />
            AI-powered verification
          </div>
          <h1 className="font-display font-800 text-4xl leading-tight mb-3" style={{ color: "var(--text)" }}>
            Know what's<br />
            <span style={{ color: "var(--brand)" }}>really inside</span><br />
            your food
          </h1>
          <p className="text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>
            Scan products for FSSAI compliance, expiry dates, ingredients, and get a personalized health score.
          </p>
        </motion.div>
      </div>

      {/* Category Cards */}
      <div className="px-5 space-y-3">
        <motion.button
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.45 }}
          onClick={() => handleStart("grocery")}
          className="w-full card text-left relative overflow-hidden group active:scale-[0.98] transition-transform"
        >
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ background: "linear-gradient(135deg, rgba(34,160,94,0.06), transparent)" }} />
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: "var(--bg-muted)" }}>
              <Scan size={22} style={{ color: "var(--brand)" }} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-display font-700 text-base mb-0.5" style={{ color: "var(--text)" }}>
                Grocery Products
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Scan barcode, ingredients, nutrition label, expiry & FSSAI number
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {["Barcode", "OCR", "FSSAI", "Health Score"].map((tag) => (
                  <span key={tag} className="text-xs px-2 py-0.5 rounded-full"
                    style={{ background: "var(--bg-muted)", color: "var(--text-muted)", border: "1px solid var(--border)" }}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <ChevronRight size={18} style={{ color: "var(--text-faint)" }} className="flex-shrink-0 mt-1" />
          </div>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.45 }}
          onClick={() => handleStart("produce")}
          className="w-full card text-left relative overflow-hidden group active:scale-[0.98] transition-transform"
        >
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ background: "linear-gradient(135deg, rgba(249,115,22,0.06), transparent)" }} />
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
              style={{ background: "var(--bg-muted)" }}>
              <Apple size={22} style={{ color: "var(--accent)" }} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-display font-700 text-base mb-0.5" style={{ color: "var(--text)" }}>
                Fruits & Vegetables
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Freshness detection, ripeness estimation, and quality scoring via computer vision
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {["OpenCV", "Freshness", "Ripeness", "Quality"].map((tag) => (
                  <span key={tag} className="text-xs px-2 py-0.5 rounded-full"
                    style={{ background: "var(--bg-muted)", color: "var(--text-muted)", border: "1px solid var(--border)" }}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <ChevronRight size={18} style={{ color: "var(--text-faint)" }} className="flex-shrink-0 mt-1" />
          </div>
        </motion.button>
      </div>

      {/* Quick Actions */}
      <div className="px-5 mt-5 grid grid-cols-2 gap-3">
        <motion.button
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          onClick={() => router.push("/history")}
          className="card flex items-center gap-3 group active:scale-[0.98] transition-transform"
        >
          <History size={18} style={{ color: "var(--brand)" }} />
          <span className="font-500 text-sm" style={{ color: "var(--text)" }}>Scan History</span>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          onClick={() => router.push("/onboarding")}
          className="card flex items-center gap-3 group active:scale-[0.98] transition-transform"
        >
          <ShieldCheck size={18} style={{ color: "var(--accent)" }} />
          <span className="font-500 text-sm" style={{ color: "var(--text)" }}>
            {hasProfile ? "Update Profile" : "Health Profile"}
          </span>
        </motion.button>
      </div>

      {/* Stats strip */}
      {hasProfile && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mx-5 mt-5 rounded-2xl px-4 py-3 flex items-center gap-2 text-sm"
          style={{ background: "var(--bg-muted)", border: "1px solid var(--border)" }}>
          <ShieldCheck size={14} style={{ color: "var(--brand)" }} />
          <span style={{ color: "var(--text-muted)" }}>Health profile active — personalized scores enabled</span>
        </motion.div>
      )}
    </div>
  );
}
