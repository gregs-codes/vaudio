"use client"

import type React from "react"

import { Shuffle, BarChart3, Waves, Circle, Sparkles, Check } from "lucide-react"
import { cn } from "@/lib/utils"

export type VisualizerStyle = "random" | "bars" | "wave" | "circular" | "particles"

interface VisualizerStylePickerProps {
  value: VisualizerStyle[]
  onChange: (value: VisualizerStyle[]) => void
}

const styles: { value: VisualizerStyle; label: string; icon: React.ReactNode }[] = [
  { value: "random", label: "Random", icon: <Shuffle className="w-5 h-5" /> },
  { value: "bars", label: "Bars", icon: <BarChart3 className="w-5 h-5" /> },
  { value: "wave", label: "Wave", icon: <Waves className="w-5 h-5" /> },
  { value: "circular", label: "Circular", icon: <Circle className="w-5 h-5" /> },
  { value: "particles", label: "Particles", icon: <Sparkles className="w-5 h-5" /> },
]

export function VisualizerStylePicker({ value, onChange }: VisualizerStylePickerProps) {
  const handleToggle = (styleValue: VisualizerStyle) => {
    if (styleValue === "random") {
      // Random replaces all other selections
      onChange(["random"])
      return
    }

    // If random is currently selected and we click something else, replace it
    if (value.includes("random")) {
      onChange([styleValue])
      return
    }

    // Toggle the style
    if (value.includes(styleValue)) {
      // Don't allow deselecting the last style
      if (value.length === 1) return
      onChange(value.filter((v) => v !== styleValue))
    } else {
      onChange([...value, styleValue])
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">Select multiple to show in grid layout</p>
      <div className="grid grid-cols-5 gap-2">
        {styles.map((style) => {
          const isSelected = value.includes(style.value)
          return (
            <button
              key={style.value}
              onClick={() => handleToggle(style.value)}
              className={cn(
                "relative flex flex-col items-center gap-2 p-3 rounded-xl border transition-all duration-300",
                "backdrop-blur-sm",
                isSelected
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border/50 bg-card/30 text-muted-foreground hover:border-border hover:bg-card/50",
              )}
            >
              {isSelected && (
                <div className="absolute top-1 right-1">
                  <Check className="w-3 h-3 text-primary" />
                </div>
              )}
              {style.icon}
              <span className="text-xs font-medium">{style.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
