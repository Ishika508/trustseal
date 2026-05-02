"use client";

// Known concerning ingredients to highlight
const CONCERNING = [
  "msg", "monosodium glutamate", "aspartame", "saccharin", "acesulfame",
  "tbhq", "bha", "bht", "sodium nitrate", "sodium benzoate",
  "high fructose", "trans fat", "partially hydrogenated",
  "artificial color", "artificial flavour", "artificial flavor",
];

interface Props {
  ingredients: string[];
}

export function IngredientsList({ ingredients }: Props) {
  const isConcerning = (ing: string) =>
    CONCERNING.some((c) => ing.toLowerCase().includes(c));

  return (
    <div className="card mt-1">
      <div className="flex flex-wrap gap-1.5">
        {ingredients.map((ing, i) => {
          const bad = isConcerning(ing);
          return (
            <span key={i}
              className="text-xs px-2 py-1 rounded-lg font-500 border"
              style={bad
                ? { background: "rgba(249,115,22,0.08)", color: "var(--accent)", borderColor: "rgba(249,115,22,0.25)" }
                : { background: "var(--bg-muted)", color: "var(--text-muted)", borderColor: "var(--border)" }
              }>
              {bad && "⚠ "}{ing}
            </span>
          );
        })}
      </div>
      {ingredients.some(isConcerning) && (
        <p className="mt-3 text-xs" style={{ color: "var(--text-faint)" }}>
          ⚠ Orange = ingredient to watch
        </p>
      )}
    </div>
  );
}
