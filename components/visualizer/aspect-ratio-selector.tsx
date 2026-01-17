"use client"

import { Monitor, Smartphone } from "lucide-react"
import { cn } from "@/lib/utils"

export type AspectRatio = "16:9" | "9:16"

interface AspectRatioSelectorProps {
  value: AspectRatio
  onChange: (value: AspectRatio) => void
}

export function AspectRatioSelector({ value, onChange }: AspectRatioSelectorProps) {
  return (
    <div className="flex gap-3">
      <button
        onClick={() => onChange("16:9")}
        className={cn(
          "flex-1 flex flex-col items-center gap-2 p-4 rounded-xl border transition-all duration-300",
          "backdrop-blur-sm",
          value === "16:9"
            ? "border-primary bg-primary/10 text-foreground"
            : "border-border/50 bg-card/30 text-muted-foreground hover:border-border hover:bg-card/50",
        )}
      >
        <Monitor className="w-6 h-6" />
        <span className="text-sm font-medium">16:9</span>
        <span className="text-xs opacity-70">Landscape</span>
      </button>
      <button
        onClick={() => onChange("9:16")}
        className={cn(
          "flex-1 flex flex-col items-center gap-2 p-4 rounded-xl border transition-all duration-300",
          "backdrop-blur-sm",
          value === "9:16"
            ? "border-primary bg-primary/10 text-foreground"
            : "border-border/50 bg-card/30 text-muted-foreground hover:border-border hover:bg-card/50",
        )}
      >
        <Smartphone className="w-6 h-6" />
        <span className="text-sm font-medium">9:16</span>
        <span className="text-xs opacity-70">Portrait</span>
      </button>
    </div>
  )
}
