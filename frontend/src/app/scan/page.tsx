"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Camera, Upload, CheckCircle, Loader2,
  Barcode, FileText, Leaf, Apple, Info, Zap
} from "lucide-react";
import { scanFull, analyzeFreshness } from "@/lib/api";
import { captureFrameFromVideo } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import toast from "react-hot-toast";
import type { ScanStep, ScanResult, FreshnessResult } from "@/types";

/* ---- Step definitions for grocery scan ---- */
const GROCERY_STEPS: { id: ScanStep; label: string; hint: string; icon: React.ReactNode; required: boolean }[] = [
  { id: "barcode",     label: "Barcode",      hint: "Point at the barcode on the front/back",        icon: <Barcode size={20} />,    required: false },
  { id: "back",        label: "Back Label",   hint: "Show the full back of the product",             icon: <FileText size={20} />,   required: true  },
  { id: "ingredients", label: "Ingredients",  hint: "Zoom in on the ingredients list",               icon: <FileText size={20} />,   required: false },
  { id: "nutrition",   label: "Nutrition",    hint: "Show the nutrition facts table",                icon: <FileText size={20} />,   required: false },
  { id: "expiry",      label: "Expiry Date",  hint: "Point at the expiry / best-before date",        icon: <Info size={20} />,       required: false },
];

type CapturedImages = Partial<Record<ScanStep, File>>;

export default function ScanPage() {
  const router = useRouter();
  const params = useSearchParams();
  const category = (params.get("category") || "grocery") as "grocery" | "produce";
  const { ensureAuth } = useAuth();

  /* ---- state ---- */
  const [currentStep, setCurrentStep] = useState<ScanStep>(category === "grocery" ? "barcode" : "idle");
  const [captured, setCaptured] = useState<CapturedImages>({});
  const [processing, setProcessing] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [produceType, setProduceType] = useState("watermelon");
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* ---- camera helpers ---- */
  const startCamera = useCallback(async () => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      console.error("Camera error:", err);
      toast.error("Camera access denied. Use the upload button instead.");
    }
  }, [facingMode]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (currentStep !== "idle" && currentStep !== "processing" && currentStep !== "done") {
      startCamera();
    }
    return () => stopCamera();
  }, [currentStep, startCamera, stopCamera]);

  /* ---- capture photo from camera ---- */
  const capturePhoto = async () => {
    if (!videoRef.current) return;
    try {
      const blob = await captureFrameFromVideo(videoRef.current);
      const file = new File([blob], `${currentStep}.jpg`, { type: "image/jpeg" });
      setCaptured((prev) => ({ ...prev, [currentStep]: file }));
      toast.success(`${currentStep} captured!`);
      advanceStep();
    } catch {
      toast.error("Capture failed. Try again.");
    }
  };

  /* ---- advance to next step or process ---- */
  const advanceStep = () => {
    stopCamera();
    if (category === "produce") {
      submitProduce();
      return;
    }
    const steps = GROCERY_STEPS.map((s) => s.id);
    const idx = steps.indexOf(currentStep as ScanStep);
    if (idx < steps.length - 1) {
      setCurrentStep(steps[idx + 1]);
    } else {
      submitGrocery();
    }
  };

  const skipStep = () => {
    stopCamera();
    const steps = GROCERY_STEPS.map((s) => s.id);
    const idx = steps.indexOf(currentStep as ScanStep);
    if (idx < steps.length - 1) {
      setCurrentStep(steps[idx + 1]);
    } else {
      submitGrocery();
    }
  };

  /* ---- file upload fallback ---- */
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCaptured((prev) => ({ ...prev, [currentStep]: file }));
    toast.success(`Image selected!`);
    advanceStep();
    e.target.value = "";
  };

  /* ---- submit grocery scan ---- */
  const submitGrocery = async () => {
    setCurrentStep("processing");
    setProcessing(true);
    try {
      await ensureAuth();
      const form = new FormData();
      if (captured.barcode)     form.append("barcode_image", captured.barcode);
      if (captured.back)        form.append("back_image", captured.back);
      if (captured.ingredients) form.append("ingredients_image", captured.ingredients);
      if (captured.nutrition)   form.append("nutrition_image", captured.nutrition);
      if (captured.expiry)      form.append("expiry_image", captured.expiry);

      const result: ScanResult = await scanFull(form);
      // Save to sessionStorage for the dashboard page
      sessionStorage.setItem("ts_scan_result", JSON.stringify(result));
      router.push("/dashboard");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Scan failed";
      toast.error(msg);
      setCurrentStep("back");
      setProcessing(false);
    }
  };

  /* ---- submit produce ---- */
  const submitProduce = async () => {
    setCurrentStep("processing");
    setProcessing(true);
    try {
      await ensureAuth();
      const file = captured["idle" as ScanStep] || Object.values(captured)[0];
      if (!file) throw new Error("No image captured");
      const result: FreshnessResult = await analyzeFreshness(file, produceType);
      sessionStorage.setItem("ts_freshness_result", JSON.stringify(result));
      router.push("/dashboard?type=produce");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Analysis failed";
      toast.error(msg);
      setCurrentStep("idle");
      setProcessing(false);
    }
  };

  /* ---- produce start ---- */
  const startProduce = async () => {
    setCurrentStep("back"); // reuse "back" step id as the single produce capture step
    await startCamera();
  };

  const capturedCount = Object.keys(captured).length;
  const currentStepInfo = GROCERY_STEPS.find((s) => s.id === currentStep);

  /* ---- processing screen ---- */
  if (currentStep === "processing") {
    return (
      <div className="page-container items-center justify-center gap-5 px-8 text-center">
        <motion.div
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
          className="w-20 h-20 rounded-3xl flex items-center justify-center"
          style={{ background: "rgba(34,160,94,0.12)", border: "2px solid var(--brand)" }}>
          <Zap size={32} style={{ color: "var(--brand)" }} />
        </motion.div>
        <h2 className="font-display font-700 text-2xl" style={{ color: "var(--text)" }}>Analysing…</h2>
        <div className="space-y-2 w-full max-w-xs">
          {["Running OCR pipeline", "Detecting FSSAI number", "Checking expiry date", "Calculating health score"].map((msg, i) => (
            <motion.div key={msg} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.5 }}
              className="flex items-center gap-2.5 text-sm" style={{ color: "var(--text-muted)" }}>
              <Loader2 size={14} className="animate-spin flex-shrink-0" style={{ color: "var(--brand)" }} />
              {msg}
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  /* ---- produce selection screen ---- */
  if (category === "produce" && currentStep === "idle") {
    const produceOptions = [
      { value: "watermelon", emoji: "🍉", label: "Watermelon" },
      { value: "apple",      emoji: "🍎", label: "Apple" },
      { value: "banana",     emoji: "🍌", label: "Banana" },
      { value: "tomato",     emoji: "🍅", label: "Tomato" },
      { value: "mango",      emoji: "🥭", label: "Mango" },
      { value: "other",      emoji: "🥦", label: "Other" },
    ];
    return (
      <div className="page-container" style={{ background: "var(--bg)" }}>
        <div className="flex items-center gap-3 px-4 pt-10 pb-6">
          <button onClick={() => router.back()} className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: "var(--bg-muted)", border: "1px solid var(--border)" }}>
            <ArrowLeft size={16} style={{ color: "var(--text)" }} />
          </button>
          <h1 className="font-display font-700 text-xl" style={{ color: "var(--text)" }}>
            Select Produce
          </h1>
        </div>
        <div className="px-5">
          <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>
            What are you scanning? Our AI adapts the freshness model to each produce type.
          </p>
          <div className="grid grid-cols-3 gap-3 mb-6">
            {produceOptions.map((p) => (
              <button key={p.value} onClick={() => setProduceType(p.value)}
                className="card flex flex-col items-center gap-2 py-4 active:scale-[0.96] transition-all"
                style={produceType === p.value ? { borderColor: "var(--brand)", background: "rgba(34,160,94,0.08)" } : {}}>
                <span className="text-3xl">{p.emoji}</span>
                <span className="text-xs font-600" style={{ color: "var(--text)" }}>{p.label}</span>
              </button>
            ))}
          </div>

          {/* Upload option */}
          <div className="mb-4">
            <label className="btn-secondary w-full cursor-pointer flex items-center justify-center gap-2 py-4">
              <Upload size={18} />
              Upload Photo
              <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setCaptured({ ["idle" as ScanStep]: file });
                  submitProduce();
                }
                e.target.value = "";
              }} />
            </label>
          </div>
          <button onClick={startProduce} className="btn-primary w-full py-4 text-base">
            <Camera size={20} />
            Open Camera
          </button>
        </div>
      </div>
    );
  }

  /* ---- camera scanning screen ---- */
  return (
    <div className="page-container bg-black" style={{ background: "#000" }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 pt-10 pb-3 z-10">
        <button onClick={() => { stopCamera(); router.back(); }}
          className="w-9 h-9 rounded-xl flex items-center justify-center bg-black/40 backdrop-blur">
          <ArrowLeft size={16} className="text-white" />
        </button>

        {category === "grocery" && (
          <div className="flex gap-1.5">
            {GROCERY_STEPS.map((s, i) => {
              const done = !!captured[s.id];
              const active = s.id === currentStep;
              return (
                <div key={s.id} className="w-2 h-2 rounded-full transition-all"
                  style={{
                    background: done ? "#22a05e" : active ? "white" : "rgba(255,255,255,0.3)",
                    transform: active ? "scale(1.3)" : "scale(1)",
                  }} />
              );
            })}
          </div>
        )}

        <button onClick={() => setFacingMode((f) => f === "environment" ? "user" : "environment")}
          className="w-9 h-9 rounded-xl flex items-center justify-center bg-black/40 backdrop-blur">
          <Camera size={16} className="text-white" />
        </button>
      </div>

      {/* Video feed */}
      <div className="flex-1 relative camera-frame mx-3 rounded-2xl overflow-hidden">
        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" style={{ minHeight: 380 }} />

        {/* Scan overlay */}
        {cameraActive && (
          <>
            <div className="scan-overlay-corner tl" />
            <div className="scan-overlay-corner tr" />
            <div className="scan-overlay-corner bl" />
            <div className="scan-overlay-corner br" />
            <div className="scan-line" />
          </>
        )}

        {/* Step label overlay */}
        {currentStepInfo && (
          <div className="absolute bottom-4 left-4 right-4">
            <div className="rounded-xl px-4 py-3 backdrop-blur-md bg-black/50">
              <p className="text-white font-display font-600 text-sm mb-0.5">{currentStepInfo.label}</p>
              <p className="text-white/70 text-xs">{currentStepInfo.hint}</p>
            </div>
          </div>
        )}

        {/* Captured thumbnails */}
        {capturedCount > 0 && (
          <div className="absolute top-3 right-3 flex flex-col gap-1.5">
            {Object.entries(captured).map(([key, file]) => (
              <div key={key} className="w-10 h-10 rounded-lg border-2 border-green-400 overflow-hidden">
                <img src={URL.createObjectURL(file)} alt={key} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className="px-4 py-6 space-y-3">
        {/* Capture button */}
        <div className="flex items-center justify-center gap-4">
          {/* Upload fallback */}
          <label className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white/10 cursor-pointer">
            <Upload size={20} className="text-white" />
            <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileUpload} />
          </label>

          {/* Main capture */}
          <button onClick={capturePhoto}
            className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center active:scale-95 transition-transform"
            style={{ background: "var(--brand)" }}>
            <Camera size={28} className="text-white" />
          </button>

          {/* Skip */}
          <button onClick={skipStep}
            className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white/10">
            <span className="text-white text-xs font-600">Skip</span>
          </button>
        </div>

        {/* Step progress text */}
        {category === "grocery" && (
          <p className="text-center text-white/60 text-xs">
            {capturedCount} of {GROCERY_STEPS.length} images captured
            {capturedCount >= 1 && " • At least 1 required to analyze"}
          </p>
        )}

        {/* Analyze now shortcut */}
        {capturedCount >= 1 && category === "grocery" && (
          <button onClick={submitGrocery}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/10 text-white text-sm font-600 active:scale-[0.98]">
            <Zap size={16} />
            Analyse Now ({capturedCount} image{capturedCount > 1 ? "s" : ""})
          </button>
        )}
      </div>
    </div>
  );
}
