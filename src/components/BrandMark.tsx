type BrandMarkProps = {
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClass = {
  sm: "text-base gap-0",
  md: "text-lg sm:text-xl gap-0",
  lg: "text-2xl sm:text-3xl gap-0.5",
};

/**
 * Styled wordmark: gradient “Pro” + crisp “Learner”.
 */
export function BrandMark({ size = "md", className = "" }: BrandMarkProps) {
  return (
    <span
      className={`font-display inline-flex select-none items-baseline font-semibold tracking-tight ${sizeClass[size]} ${className}`}
    >
      <span className="bg-gradient-to-br from-sky-300 via-cyan-200 to-indigo-300 bg-clip-text font-bold text-transparent drop-shadow-[0_0_18px_rgba(56,189,248,0.35)]">
        Pro
      </span>
      <span className="text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.4)]">
        Learner
      </span>
    </span>
  );
}
