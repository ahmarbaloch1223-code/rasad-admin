import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  children: string;
  tone?: "success" | "warning" | "danger" | "info" | "neutral";
  className?: string;
}

const tones = {
  success: "border-[#238B57]/20 bg-[#238B57]/10 text-[#238B57]",
  warning: "border-[#B7791F]/20 bg-[#B7791F]/10 text-[#B7791F]",
  danger: "border-[#C43D3D]/20 bg-[#C43D3D]/10 text-[#C43D3D]",
  info: "border-[#2D69B3]/20 bg-[#2D69B3]/10 text-[#2D69B3]",
  neutral: "border-[var(--border)] bg-black/[0.03] text-[var(--muted)]",
};

export function StatusBadge({ children, tone = "neutral", className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-1 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
