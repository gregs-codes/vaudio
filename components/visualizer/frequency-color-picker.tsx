"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

export interface FrequencyColors {
  peak: string
  high: string
  mid: string
  low: string
}

interface FrequencyColorPickerProps {
  value: FrequencyColors
  onChange: (value: FrequencyColors) => void
  disabled?: boolean
}

const colorThemes = {
  basic: [
    { peak: "#ff00ff", high: "#00ffff", mid: "#00ff00", low: "#ff0000" },
    { peak: "#ff1493", high: "#00bfff", mid: "#32cd32", low: "#ffa500" },
    { peak: "#ff69b4", high: "#87ceeb", mid: "#ffff00", low: "#ff4500" },
  ],
  electronic: [
    { peak: "#ff006e", high: "#0ff", mid: "#7b2cbf", low: "#9d4edd" },
    { peak: "#ff006e", high: "#00d4ff", mid: "#c77dff", low: "#e0aaff" },
    { peak: "#ff1493", high: "#00ffff", mid: "#7b2cbf", low: "#ff006e" },
  ],
  mellow: [
    { peak: "#ff9a76", high: "#ffc75f", mid: "#845ec2", low: "#d65db1" },
    { peak: "#ff6f91", high: "#f9f871", mid: "#a8e6cf", low: "#c7ceea" },
    { peak: "#f38181", high: "#ffeaa7", mid: "#74b9ff", low: "#a29bfe" },
  ],
  dark: [
    { peak: "#222", high: "#444", mid: "#666", low: "#999" },
    { peak: "#1a1a1a", high: "#333", mid: "#555", low: "#777" },
    { peak: "#0d0d0d", high: "#2a2a2a", mid: "#4a4a4a", low: "#888" },
  ],
}

const defaultPresets: FrequencyColors[] = [
  { peak: "#ff00ff", high: "#00ffff", mid: "#00ff00", low: "#ff0000" },
  { peak: "#ff1493", high: "#00bfff", mid: "#32cd32", low: "#ffa500" },
  { peak: "#ff69b4", high: "#87ceeb", mid: "#ffff00", low: "#ff4500" },
]

export function FrequencyColorPicker({ value, onChange, disabled = false }: FrequencyColorPickerProps) {
  const [expanded, setExpanded] = useState(false)
  const [selectedTheme, setSelectedTheme] = useState<keyof typeof colorThemes>("basic")

  const frequencyBands = [
    { key: "peak", label: "Peak", description: "Highest frequencies" },
    { key: "high", label: "High", description: "6k-20kHz" },
    { key: "mid", label: "Mid", description: "250Hz-2kHz" },
    { key: "low", label: "Low", description: "20-250Hz" },
  ] as const

  return (
    <div className="space-y-2">
      <button
        onClick={() => setExpanded(!expanded)}
        disabled={disabled}
        className={cn(
          "w-full flex items-center justify-between px-3 py-2 rounded-lg border transition-all",
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-border",
          "border-border/50 bg-card/30 text-muted-foreground",
        )}
      >
        <span className="text-sm">Frequency Colors</span>
        <ChevronDown className={cn("w-4 h-4 transition-transform", expanded && "rotate-180")} />
      </button>

      {expanded && (
        <div className="space-y-3 p-3 rounded-lg bg-card/30 border border-border/50">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Color Themes</p>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(colorThemes) as Array<keyof typeof colorThemes>).map((theme) => (
                <button
                  key={theme}
                  onClick={() => {
                    setSelectedTheme(theme)
                    onChange(colorThemes[theme][0])
                  }}
                  disabled={disabled}
                  className={cn(
                    "px-2 py-1 rounded text-xs font-medium border transition-all capitalize",
                    selectedTheme === theme
                      ? "border-primary bg-primary/20 text-foreground"
                      : "border-border/50 bg-card/50 text-muted-foreground hover:bg-card/70",
                  )}
                >
                  {theme}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 p-2 rounded bg-background/30 border border-border/30">
            {frequencyBands.map((band) => (
              <div key={band.key} className="flex items-center gap-2">
                <label className="text-xs text-muted-foreground flex-1">
                  <div>{band.label}</div>
                  <div className="text-xs opacity-70">{band.description}</div>
                </label>
                <input
                  type="color"
                  value={value[band.key]}
                  onChange={(e) => onChange({ ...value, [band.key]: e.target.value })}
                  disabled={disabled}
                  className="w-10 h-8 rounded cursor-pointer border border-border/50"
                />
              </div>
            ))}
          </div>

          <div className="pt-2 space-y-1 border-t border-border/50">
            <p className="text-xs text-muted-foreground mb-2">Quick Presets:</p>
            {colorThemes[selectedTheme].map((preset, idx) => (
              <button
                key={idx}
                onClick={() => onChange(preset)}
                disabled={disabled}
                className="w-full flex gap-1 p-1 rounded border border-border/50 hover:border-border transition-all"
              >
                {(Object.keys(preset) as Array<keyof FrequencyColors>).map((key) => (
                  <div key={key} className="flex-1 h-6 rounded" style={{ backgroundColor: preset[key] }} />
                ))}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
