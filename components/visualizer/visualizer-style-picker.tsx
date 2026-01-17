"use client"

import type React from "react"
import { Shuffle, BarChart3, Waves, Circle, Sparkles, Activity, Users } from "lucide-react"
import { cn } from "@/lib/utils"

export type VisualizerStyle = "random" | "bars" | "wave" | "circular" | "particles" | "vu-meter" | "dancers" | "spheres"
export type FrequencyBand = "full" | "bass" | "mid" | "vocal" | "treble"
export type VisualizerTheme = "basic" | "electronic" | "mellow" | "dark"

export interface VisualizerSlot {
  id: string
  style: VisualizerStyle
  frequency: FrequencyBand
  theme?: VisualizerTheme
  peakColor?: string
  highColor?: string
  midColor?: string
  lowColor?: string
}

interface VisualizerStylePickerProps {
  slots: VisualizerSlot[]
  onChange: (slots: VisualizerSlot[]) => void
}

const visualizerStyles: { value: VisualizerStyle; label: string; icon: React.ReactNode }[] = [
  { value: "random", label: "Random", icon: <Shuffle className="w-4 h-4" /> },
  { value: "bars", label: "Bars", icon: <BarChart3 className="w-4 h-4" /> },
  { value: "wave", label: "Wave", icon: <Waves className="w-4 h-4" /> },
  { value: "circular", label: "Circular", icon: <Circle className="w-4 h-4" /> },
  { value: "particles", label: "Particles", icon: <Sparkles className="w-4 h-4" /> },
  { value: "vu-meter", label: "VU Meter", icon: <Activity className="w-4 h-4" /> },
  { value: "dancers", label: "Dancers", icon: <Users className="w-4 h-4" /> },
  { value: "spheres", label: "Spheres", icon: <Circle className="w-4 h-4" /> },
]

const frequencies: { value: FrequencyBand; label: string; range: string }[] = [
  { value: "full", label: "Full", range: "All" },
  { value: "bass", label: "Bass", range: "20-250Hz" },
  { value: "mid", label: "Mid", range: "250-2kHz" },
  { value: "vocal", label: "Vocal", range: "2k-6kHz" },
  { value: "treble", label: "Treble", range: "6k-20kHz" },
]

const colorThemes = {
  basic: { peak: "#ff00ff", high: "#00ffff", mid: "#00ff00", low: "#ff0000" },
  electronic: { peak: "#ff006e", high: "#0ff", mid: "#7b2cbf", low: "#9d4edd" },
  mellow: { peak: "#ff9a76", high: "#ffc75f", mid: "#845ec2", low: "#d65db1" },
  dark: { peak: "#b0b0b0", high: "#808080", mid: "#606060", low: "#a9a9a9" }, // Changed to grey tones instead of black
}

export function VisualizerStylePicker({ slots, onChange }: VisualizerStylePickerProps) {
  const handleCountChange = (count: 1 | 2 | 4) => {
    const currentCount = slots.length
    if (count === currentCount) return

    if (count > currentCount) {
      const newSlots = [...slots]
      for (let i = currentCount; i < count; i++) {
        newSlots.push({
          id: `slot-${i}`,
          style: "bars",
          frequency: "full",
          theme: "basic",
          peakColor: "#ff00ff",
          highColor: "#00ffff",
          midColor: "#00ff00",
          lowColor: "#ff0000",
        })
      }
      onChange(newSlots)
    } else {
      onChange(slots.slice(0, count))
    }
  }

  const handleSlotChange = (slotId: string, updates: Partial<VisualizerSlot>) => {
    onChange(slots.map((slot) => (slot.id === slotId ? { ...slot, ...updates } : slot)))
  }

  const handleThemeChange = (slotId: string, theme: VisualizerTheme) => {
    const themeColors = colorThemes[theme]
    handleSlotChange(slotId, {
      theme,
      peakColor: themeColors.peak,
      highColor: themeColors.high,
      midColor: themeColors.mid,
      lowColor: themeColors.low,
    })
  }

  return (
    <div className="space-y-4">
      {/* Count Selector */}
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">Select number of visualizers</p>
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 4].map((count) => (
            <button
              key={count}
              onClick={() => handleCountChange(count as 1 | 2 | 4)}
              className={cn(
                "px-3 py-2 rounded-lg border text-sm font-medium transition-all",
                slots.length === count
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border/50 bg-card/30 text-muted-foreground hover:border-border hover:bg-card/50",
              )}
            >
              {count}
            </button>
          ))}
        </div>
      </div>

      {/* Slot Configuration */}
      <div className="space-y-3">
        {slots.map((slot, index) => (
          <div key={slot.id} className="border border-border/50 rounded-lg p-3 bg-card/20 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Slot {index + 1}</p>

            {/* Visualizer Type */}
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Visualizer Type</label>
              <select
                value={slot.style}
                onChange={(e) => handleSlotChange(slot.id, { style: e.target.value as VisualizerStyle })}
                className="w-full px-2 py-1.5 rounded border border-border/50 bg-background text-sm text-foreground"
              >
                {visualizerStyles.map((style) => (
                  <option key={style.value} value={style.value}>
                    {style.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Frequency Band */}
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Frequency Band</label>
              <select
                value={slot.frequency}
                onChange={(e) => handleSlotChange(slot.id, { frequency: e.target.value as FrequencyBand })}
                className="w-full px-2 py-1.5 rounded border border-border/50 bg-background text-sm text-foreground"
              >
                {frequencies.map((freq) => (
                  <option key={freq.value} value={freq.value}>
                    {freq.label} ({freq.range})
                  </option>
                ))}
              </select>
            </div>

            {/* Theme Selector */}
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Color Theme</label>
              <div className="grid grid-cols-4 gap-1">
                {(Object.keys(colorThemes) as VisualizerTheme[]).map((theme) => (
                  <button
                    key={theme}
                    onClick={() => handleThemeChange(slot.id, theme)}
                    className={cn(
                      "px-2 py-1 rounded text-xs font-medium border transition-all capitalize",
                      slot.theme === theme
                        ? "border-primary bg-primary/20 text-foreground"
                        : "border-border/50 bg-card/50 text-muted-foreground hover:bg-card/70",
                    )}
                  >
                    {theme}
                  </button>
                ))}
              </div>
            </div>

            {/* Colors */}
            <div className="grid grid-cols-4 gap-2">
              {[
                { key: "peakColor", label: "Peak", default: "#ff00ff" },
                { key: "highColor", label: "High", default: "#00ffff" },
                { key: "midColor", label: "Mid", default: "#00ff00" },
                { key: "lowColor", label: "Low", default: "#ff0000" },
              ].map(({ key, label, default: defaultColor }) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-xs text-muted-foreground">{label}</label>
                  <input
                    type="color"
                    value={(slot as any)[key] || defaultColor}
                    onChange={(e) => handleSlotChange(slot.id, { [key]: e.target.value })}
                    className="w-full h-8 rounded cursor-pointer border border-border/50"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
