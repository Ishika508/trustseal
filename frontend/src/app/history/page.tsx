"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft, Trash2, ShieldCheck, ShieldAlert,
  TrendingUp, BarChart2, RefreshCw, Clock
} from "lucide-react";
import { getHistory, getHistoryStats, deleteScan } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { scoreColor, scoreLabel, formatDate } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import toast from "react-hot-toast";
import type { ScanRecord } from "@/types";

interface Stats {
  total_scans: number;
  avg_trust_score: number;
  avg_health_score: number;
  suspicious_count: number;
  expired_count: number;
  fssai_detected_count: number;
  fssai_missing_count: number;
}

export default function HistoryPage() {
  const router = useRouter();
  const { ensureAuth } = useAuth();

  const [records, setRecords] = useState<ScanRecord[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [tab, setTab] = useState<"history" | "stats">("history");

  const load = useCallback(async (p = 1) => {
    try {
      await ensureAuth();
      const [histData, statsData] = await Promise.all([
        getHistory(p, 20),
        p === 1 ? getHistoryStats() : Promise.resolve(stats),
      ]);
      setRecords(p === 1 ? histData.records : (prev) => [...prev, ...histData.records]);
      if (p === 1 && statsData) setStats(statsData);
      setHasMore(p < histData.pages);
      setPage(p);
    } catch {
      toast.error("Failed to load history");
    } finally {
      setLoading(false);
    }
  }, [ensureAuth]);

  useEffect(() => { load(1); }, [load]);

  const handleDelete = async (id: number) => {
    try {
      await deleteScan(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
      toast.success("Deleted");
      if (stats) setStats({ ...stats, total_scans: stats.total_scans - 1 });
    } catch {
      toast.error("Could not delete");
    }
  };

  return (
    <div className="page-container" style={{ background: "var(--bg)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-10 pb-2">
        <button onClick={() => router.back()} className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: "var(--bg-muted)", border: "1px solid var(--border)" }}>
          <ArrowLeft size={16} style={{ color: "var(--text)" }} />
        </button>
        <span className="font-display font-700 text-base" style={{ color: "var(--text)" }}>Scan History</span>
        <ThemeToggle />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mx-4 mt-3 p-1 rounded-xl" style={{ background: "var(--bg-muted)", border: "1px solid var(--border)" }}>
        {(["history", "stats"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className="flex-1 py-2 rounded-lg text-sm font-600 transition-all capitalize"
            style={tab === t
              ? { background: "var(--bg-card)", color: "var(--brand)", boxShadow: "0 1px 6px rgba(0,0,0,0.08)" }
              : { color: "var(--text-muted)" }}>
            {t === "history" ? "History" : "Analytics"}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto pb-24 px-4 mt-4 space-y-3">

        {/* ---- STATS TAB ---- */}
        {tab === "stats" && stats && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            {/* Total scans banner */}
            <div className="card text-center py-5">
              <p className="font-display font-800 text-5xl" style={{ color: "var(--brand)" }}>{stats.total_scans}</p>
              <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>Total Products Scanned</p>
            </div>

            {/* Score row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="card text-center">
                <p className="text-xs uppercase tracking-wide mb-1" style={{ color: "var(--text-faint)" }}>Avg Trust</p>
                <p className={`font-display font-800 text-2xl ${scoreColor(stats.avg_trust_score)}`}>
                  {stats.avg_trust_score}
                </p>
              </div>
              <div className="card text-center">
                <p className="text-xs uppercase tracking-wide mb-1" style={{ color: "var(--text-faint)" }}>Avg Health</p>
                <p className={`font-display font-800 text-2xl ${scoreColor(stats.avg_health_score)}`}>
                  {stats.avg_health_score}
                </p>
              </div>
            </div>

            {/* Flags */}
            <div className="card space-y-3">
              <p className="font-display font-700 text-sm" style={{ color: "var(--text)" }}>Verification Summary</p>
              {[
                { label: "FSSAI Found", value: stats.fssai_detected_count, color: "text-brand-500", icon: <ShieldCheck size={14} /> },
                { label: "FSSAI Missing", value: stats.fssai_missing_count, color: "text-warn-500", icon: <ShieldAlert size={14} /> },
                { label: "Suspicious Products", value: stats.suspicious_count, color: "text-danger-500", icon: <ShieldAlert size={14} /> },
                { label: "Expired Products", value: stats.expired_count, color: "text-danger-500", icon: <Clock size={14} /> },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={item.color}>{item.icon}</span>
                    <span className="text-sm" style={{ color: "var(--text)" }}>{item.label}</span>
                  </div>
                  <span className={`font-display font-700 text-base ${item.color}`}>{item.value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ---- HISTORY TAB ---- */}
        {tab === "history" && (
          <>
            {loading && (
              <div className="flex flex-col items-center py-12 gap-3">
                <RefreshCw size={22} className="animate-spin" style={{ color: "var(--text-faint)" }} />
                <p className="text-sm" style={{ color: "var(--text-faint)" }}>Loading history…</p>
              </div>
            )}

            {!loading && records.length === 0 && (
              <div className="flex flex-col items-center py-16 gap-3 text-center">
                <BarChart2 size={36} style={{ color: "var(--text-faint)" }} />
                <p className="font-display font-700 text-lg" style={{ color: "var(--text)" }}>No scans yet</p>
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>Scan a product to see it here</p>
                <button onClick={() => router.push("/")} className="btn-primary mt-2">
                  Start Scanning
                </button>
              </div>
            )}

            {records.map((record, i) => (
              <motion.div key={record.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="card">
                <div className="flex items-start gap-3">
                  {/* Score badge */}
                  <div className="w-12 h-12 rounded-xl flex flex-col items-center justify-center flex-shrink-0"
                    style={{ background: "var(--bg-muted)" }}>
                    <span className={`font-display font-800 text-lg leading-none ${scoreColor(record.trust_score)}`}>
                      {Math.round(record.trust_score)}
                    </span>
                    <span className="text-[10px]" style={{ color: "var(--text-faint)" }}>trust</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-700 text-sm truncate" style={{ color: "var(--text)" }}>
                      {record.product_name || "Unknown Product"}
                    </h3>
                    <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                      {record.brand || "—"} · {record.scan_type}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {record.fssai_detected && (
                        <Tag color="green">FSSAI ✓</Tag>
                      )}
                      {record.is_expired && (
                        <Tag color="red">Expired!</Tag>
                      )}
                      {record.is_suspicious && (
                        <Tag color="orange">Suspicious</Tag>
                      )}
                      {!record.fssai_detected && !record.is_expired && !record.is_suspicious && (
                        <Tag color="gray">{scoreLabel(record.health_score)} health</Tag>
                      )}
                    </div>

                    <p className="text-[11px] mt-1.5" style={{ color: "var(--text-faint)" }}>
                      {formatDate(record.scanned_at)}
                    </p>
                  </div>

                  <button onClick={() => handleDelete(record.id)}
                    className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 active:scale-90 transition-transform"
                    style={{ background: "rgba(239,68,68,0.08)" }}>
                    <Trash2 size={14} className="text-danger-500" />
                  </button>
                </div>
              </motion.div>
            ))}

            {hasMore && (
              <button onClick={() => load(page + 1)}
                className="w-full btn-secondary py-3 text-sm">
                Load More
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Tag({ children, color }: { children: React.ReactNode; color: string }) {
  const colors: Record<string, string> = {
    green: "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400",
    red: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400",
    orange: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400",
    gray: "bg-gray-50 text-gray-600 border-gray-200 dark:bg-gray-900/20 dark:text-gray-400",
  };
  return (
    <span className={`text-[10px] px-1.5 py-0.5 rounded-md border font-600 ${colors[color]}`}>
      {children}
    </span>
  );
}
