"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Plus, X, ShieldCheck } from "lucide-react";
import { saveHealthProfile } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import toast from "react-hot-toast";

interface FormState {
  has_diabetes: boolean;
  has_high_bp: boolean;
  has_high_cholesterol: boolean;
  is_gluten_intolerant: boolean;
  is_lactose_intolerant: boolean;
  is_vegetarian: boolean;
  is_vegan: boolean;
  allergies: string[];
  dietary_goal: string;
  age_group: string;
}

const defaultForm: FormState = {
  has_diabetes: false,
  has_high_bp: false,
  has_high_cholesterol: false,
  is_gluten_intolerant: false,
  is_lactose_intolerant: false,
  is_vegetarian: false,
  is_vegan: false,
  allergies: [],
  dietary_goal: "",
  age_group: "adult",
};

const CONDITIONS = [
  { key: "has_diabetes", label: "Diabetes", emoji: "🍬", desc: "Flag high sugar & refined carbs" },
  { key: "has_high_bp", label: "High Blood Pressure", emoji: "❤️", desc: "Flag high sodium ingredients" },
  { key: "has_high_cholesterol", label: "High Cholesterol", emoji: "🫀", desc: "Flag saturated & trans fats" },
  { key: "is_gluten_intolerant", label: "Gluten Intolerant", emoji: "🌾", desc: "Flag wheat, barley, rye" },
  { key: "is_lactose_intolerant", label: "Lactose Intolerant", emoji: "🥛", desc: "Flag dairy & milk products" },
];

const DIETARY = [
  { key: "is_vegetarian", label: "Vegetarian", emoji: "🥗" },
  { key: "is_vegan", label: "Vegan", emoji: "🌱" },
];

const GOALS = [
  { value: "weight_loss", label: "Weight Loss" },
  { value: "muscle_gain", label: "Muscle Gain" },
  { value: "maintenance", label: "Maintenance" },
  { value: "heart_health", label: "Heart Health" },
];

const AGE_GROUPS = [
  { value: "child", label: "Child (< 12)" },
  { value: "teen", label: "Teen (12–17)" },
  { value: "adult", label: "Adult (18–59)" },
  { value: "senior", label: "Senior (60+)" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const params = useSearchParams();
  const category = params.get("category") || "grocery";
  const { ensureAuth } = useAuth();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(defaultForm);
  const [allergyInput, setAllergyInput] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("ts_health_profile");
    if (saved) {
      try { setForm(JSON.parse(saved)); } catch {}
    }
  }, []);

  const toggle = (key: keyof FormState) => {
    setForm((prev) => ({ ...prev, [key]: !prev[key as keyof FormState] }));
  };

  const addAllergy = () => {
    const trimmed = allergyInput.trim();
    if (trimmed && !form.allergies.includes(trimmed)) {
      setForm((prev) => ({ ...prev, allergies: [...prev.allergies, trimmed] }));
    }
    setAllergyInput("");
  };

  const removeAllergy = (a: string) => {
    setForm((prev) => ({ ...prev, allergies: prev.allergies.filter((x) => x !== a) }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await ensureAuth();
      await saveHealthProfile({
        has_diabetes: form.has_diabetes,
        has_high_bp: form.has_high_bp,
        has_high_cholesterol: form.has_high_cholesterol,
        is_gluten_intolerant: form.is_gluten_intolerant,
        is_lactose_intolerant: form.is_lactose_intolerant,
        is_vegetarian: form.is_vegetarian,
        is_vegan: form.is_vegan,
        allergies: form.allergies,
        dietary_goal: form.dietary_goal || undefined,
        age_group: form.age_group || undefined,
      });
      localStorage.setItem("ts_health_profile", JSON.stringify(form));
      toast.success("Health profile saved!");
      router.push(`/scan?category=${category}`);
    } catch {
      // Save locally even if API fails
      localStorage.setItem("ts_health_profile", JSON.stringify(form));
      toast.success("Profile saved locally!");
      router.push(`/scan?category=${category}`);
    } finally {
      setSaving(false);
    }
  };

  const steps = [
    // Step 0: Welcome
    <motion.div key="welcome" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center text-center px-5 pt-10">
      <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-6"
        style={{ background: "var(--bg-muted)", border: "2px solid var(--border)" }}>
        <ShieldCheck size={36} style={{ color: "var(--brand)" }} />
      </div>
      <h1 className="font-display font-800 text-3xl mb-3" style={{ color: "var(--text)" }}>
        Build your<br />health profile
      </h1>
      <p className="text-base leading-relaxed mb-8" style={{ color: "var(--text-muted)" }}>
        Tell us about your health conditions so TrustSeal can give you personalized warnings and scores for every product you scan.
      </p>
      <div className="w-full space-y-3">
        {[
          { icon: "🎯", text: "Personalized health scores" },
          { icon: "⚠️", text: "Warnings based on your conditions" },
          { icon: "✅", text: "Safe ingredient confirmation" },
        ].map((item) => (
          <div key={item.text} className="flex items-center gap-3 card py-3">
            <span className="text-xl">{item.icon}</span>
            <span className="font-500 text-sm" style={{ color: "var(--text)" }}>{item.text}</span>
          </div>
        ))}
      </div>
    </motion.div>,

    // Step 1: Health conditions
    <motion.div key="conditions" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="px-5 pt-4">
      <h2 className="font-display font-700 text-2xl mb-1" style={{ color: "var(--text)" }}>Health Conditions</h2>
      <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>Select all that apply</p>
      <div className="space-y-2.5">
        {CONDITIONS.map((c, i) => {
          const isOn = form[c.key as keyof FormState] as boolean;
          return (
            <motion.button
              key={c.key}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.07 }}
              onClick={() => toggle(c.key as keyof FormState)}
              className="w-full card text-left flex items-center gap-3 active:scale-[0.98] transition-all"
              style={isOn ? { borderColor: "var(--brand)", background: "rgba(34,160,94,0.06)" } : {}}
            >
              <span className="text-2xl">{c.emoji}</span>
              <div className="flex-1">
                <div className="font-600 text-sm" style={{ color: "var(--text)" }}>{c.label}</div>
                <div className="text-xs" style={{ color: "var(--text-muted)" }}>{c.desc}</div>
              </div>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${isOn ? "bg-brand-500" : ""}`}
                style={!isOn ? { background: "var(--border)" } : {}}>
                {isOn && <Check size={13} className="text-white" />}
              </div>
            </motion.button>
          );
        })}
      </div>
    </motion.div>,

    // Step 2: Diet preferences
    <motion.div key="diet" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="px-5 pt-4">
      <h2 className="font-display font-700 text-2xl mb-1" style={{ color: "var(--text)" }}>Dietary Preferences</h2>
      <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>Optional</p>

      <div className="space-y-2.5 mb-6">
        {DIETARY.map((d) => {
          const isOn = form[d.key as keyof FormState] as boolean;
          return (
            <button key={d.key} onClick={() => toggle(d.key as keyof FormState)}
              className="w-full card text-left flex items-center gap-3 active:scale-[0.98] transition-all"
              style={isOn ? { borderColor: "var(--brand)", background: "rgba(34,160,94,0.06)" } : {}}>
              <span className="text-2xl">{d.emoji}</span>
              <span className="flex-1 font-600 text-sm" style={{ color: "var(--text)" }}>{d.label}</span>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0`}
                style={{ background: isOn ? "var(--brand)" : "var(--border)" }}>
                {isOn && <Check size={13} className="text-white" />}
              </div>
            </button>
          );
        })}
      </div>

      <h3 className="font-display font-700 text-base mb-3" style={{ color: "var(--text)" }}>Dietary Goal</h3>
      <div className="grid grid-cols-2 gap-2 mb-6">
        {GOALS.map((g) => (
          <button key={g.value} onClick={() => setForm((p) => ({ ...p, dietary_goal: p.dietary_goal === g.value ? "" : g.value }))}
            className="card py-2.5 text-sm font-600 text-center active:scale-[0.98] transition-all"
            style={form.dietary_goal === g.value ? { borderColor: "var(--brand)", background: "rgba(34,160,94,0.06)", color: "var(--brand)" } : { color: "var(--text)" }}>
            {g.label}
          </button>
        ))}
      </div>

      <h3 className="font-display font-700 text-base mb-3" style={{ color: "var(--text)" }}>Age Group</h3>
      <div className="grid grid-cols-2 gap-2">
        {AGE_GROUPS.map((a) => (
          <button key={a.value} onClick={() => setForm((p) => ({ ...p, age_group: a.value }))}
            className="card py-2.5 text-sm font-600 text-center active:scale-[0.98] transition-all"
            style={form.age_group === a.value ? { borderColor: "var(--brand)", background: "rgba(34,160,94,0.06)", color: "var(--brand)" } : { color: "var(--text)" }}>
            {a.label}
          </button>
        ))}
      </div>
    </motion.div>,

    // Step 3: Allergies
    <motion.div key="allergies" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="px-5 pt-4">
      <h2 className="font-display font-700 text-2xl mb-1" style={{ color: "var(--text)" }}>Custom Allergies</h2>
      <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>Add any specific allergens to watch for</p>

      <div className="flex gap-2 mb-4">
        <input
          className="input-field flex-1"
          placeholder="e.g. peanuts, shellfish, sesame…"
          value={allergyInput}
          onChange={(e) => setAllergyInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addAllergy()}
        />
        <button onClick={addAllergy} className="btn-primary px-4 flex-shrink-0">
          <Plus size={18} />
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <AnimatePresence>
          {form.allergies.map((a) => (
            <motion.span key={a} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-500"
              style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}>
              {a}
              <button onClick={() => removeAllergy(a)}><X size={12} /></button>
            </motion.span>
          ))}
        </AnimatePresence>
        {form.allergies.length === 0 && (
          <p className="text-sm" style={{ color: "var(--text-faint)" }}>No custom allergies added</p>
        )}
      </div>

      {/* Common suggestions */}
      <p className="text-xs font-600 uppercase tracking-wide mb-2" style={{ color: "var(--text-faint)" }}>Common Allergens</p>
      <div className="flex flex-wrap gap-2">
        {["Peanuts", "Tree nuts", "Shellfish", "Fish", "Eggs", "Soy", "Sesame"].map((a) => (
          <button key={a} onClick={() => {
            if (!form.allergies.includes(a))
              setForm((p) => ({ ...p, allergies: [...p.allergies, a] }));
          }}
            className="text-xs px-2.5 py-1.5 rounded-full transition-all"
            style={{ background: "var(--bg-muted)", color: "var(--text-muted)", border: "1px solid var(--border)" }}>
            + {a}
          </button>
        ))}
      </div>
    </motion.div>,
  ];

  return (
    <div className="page-container" style={{ background: "var(--bg)" }}>
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 pt-10 pb-4">
        <button onClick={() => step > 0 ? setStep(s => s - 1) : router.back()}
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: "var(--bg-muted)", border: "1px solid var(--border)" }}>
          <ArrowLeft size={16} style={{ color: "var(--text)" }} />
        </button>
        <div className="flex-1 flex gap-1.5">
          {steps.map((_, i) => (
            <div key={i} className="h-1.5 flex-1 rounded-full transition-all duration-300"
              style={{ background: i <= step ? "var(--brand)" : "var(--border)" }} />
          ))}
        </div>
        <button onClick={() => router.push(`/scan?category=${category}`)}
          className="text-sm font-500" style={{ color: "var(--text-muted)" }}>
          Skip
        </button>
      </div>

      {/* Step content */}
      <div className="flex-1 overflow-y-auto pb-28">
        <AnimatePresence mode="wait">
          {steps[step]}
        </AnimatePresence>
      </div>

      {/* Bottom CTA */}
      <div className="fixed bottom-0 left-50% max-w-md w-full p-5"
        style={{ background: "linear-gradient(to top, var(--bg) 70%, transparent)", left: "50%", transform: "translateX(-50%)" }}>
        {step < steps.length - 1 ? (
          <button onClick={() => setStep(s => s + 1)} className="btn-primary w-full text-base py-4">
            Continue
            <ArrowRight size={18} />
          </button>
        ) : (
          <button onClick={handleSave} disabled={saving} className="btn-primary w-full text-base py-4 disabled:opacity-60">
            {saving ? "Saving…" : "Save & Start Scanning"}
            {!saving && <ArrowRight size={18} />}
          </button>
        )}
      </div>
    </div>
  );
}
