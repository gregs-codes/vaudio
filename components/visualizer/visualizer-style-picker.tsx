"use client"

import type React from "react"

import { Shuffle, BarChart3, Waves, Circle, Sparkles, Activity, Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { useState } from "react"

export type VisualizerStyle = "random" | "bars" | "wave" | "circular" | "particles" | "vu-meter"
export type FrequencyBand = "full" | "bass" | "mid" | "vocal" | "treble"

export interface StyleConfig {
  style: VisualizerStyle
  frequency: FrequencyBand
}

interface VisualizerStylePickerProps {
  value: StyleConfig[]
  onChange: (value: StyleConfig[]) => void
}

const styles: { value: VisualizerStyle; label: string; icon: React.ReactNode }[] = [
  { value: "random", label: "Random", icon: <Shuffle className="w-4 h-4" /> },
  { value: "bars", label: "Bars", icon: <BarChart3 className="w-4 h-4" /> },
  { value: "wave", label: "Wave", icon: <Waves className="w-4 h-4" /> },
  { value: "circular", label: "Circular", icon: <Circle className="w-4 h-4" /> },
  { value: "particles", label: "Particles", icon: <Sparkles className="w-4 h-4" /> },
  { value: "vu-meter", label: "VU Meter", icon: <Activity className="w-4 h-4" /> },
]

const frequencies: { value: FrequencyBand; label: string; range: string }[] = [
  { value: "full", label: "Full", range: "All" },
  { value: "bass", label: "Bass", range: "20-250Hz" },
  { value: "mid", label: "Mid", range: "250-2kHz" },
  { value: "vocal", label: "Vocal", range: "2k-6kHz" },
  { value: "treble", label: "Treble", range: "6k-20kHz" },
]

const MAX_SELECTIONS = 4

export function VisualizerStylePicker({ value, onChange }: VisualizerStylePickerProps) {
  const [expandedStyle, setExpandedStyle] = useState<VisualizerStyle | null>(null)

  const isSelected = (styleValue: VisualizerStyle) => value.some((v) => v.style === styleValue)
  const getFrequency = (styleValue: VisualizerStyle) => value.find((v) => v.style === styleValue)?.frequency || "full"

  const handleToggle = (styleValue: VisualizerStyle) => {
    if (styleValue === "random") {
      onChange([{ style: "random", frequency: "full" }])
      setExpandedStyle(null)
      return
    }

    if (value.some((v) => v.style === "random")) {
      onChange([{ style: styleValue, frequency: "full" }])
      setExpandedStyle(styleValue)
      return
    }

    if (isSelected(styleValue)) {
      if (value.length === 1) return
      onChange(value.filter((v) => v.style !== styleValue))
      if (expandedStyle === styleValue) setExpandedStyle(null)
    } else {
      let newValue = [...value, { style: styleValue, frequency: "full" as FrequencyBand }]
      if (newValue.length > MAX_SELECTIONS) {
        // Remove the first (oldest) selection to make room
        newValue = newValue.slice(1)
      }
      onChange(newValue)
      setExpandedStyle(styleValue)
    }
  }

  const handleFrequencyChange = (styleValue: VisualizerStyle, freq: FrequencyBand) => {
    onChange(value.map((v) => (v.style === styleValue ? { ...v, frequency: freq } : v)))
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">Select styles and set frequency bands</p>
        <span className="text-xs text-muted-foreground">
          {value.some((v) => v.style === "random") ? "Random" : `${value.length}/${MAX_SELECTIONS}`}
        </span>
      </div>
      <div className="space-y-2">
        {styles.map((style) => {
          const selected = isSelected(style.value)
          const expanded = expandedStyle === style.value && selected && style.value !== "random"

          return (
            <div key={style.value} className="space-y-1">
              <button
                onClick={() => handleToggle(style.value)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-lg border transition-all",
                  selected
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border/50 bg-card/30 text-muted-foreground hover:border-border hover:bg-card/50",
                )}
              >
                {selected && <Check className="w-3 h-3 text-primary" />}
                {style.icon}
                <span className="text-sm font-medium flex-1 text-left">{style.label}</span>
                {selected && style.value !== "random" && (
                  <span className="text-xs text-muted-foreground">{getFrequency(style.value)}</span>
                )}
                {selected && style.value !== "random" && (
                  <ChevronDown
                    className={cn("w-4 h-4 transition-transform", expanded && "rotate-180")}
                    onClick={(e) => {
                      e.stopPropagation()
                      setExpandedStyle(expanded ? null : style.value)
                    }}
                  />
                )}
              </button>

              {expanded && (
                <div className="flex gap-1 pl-6">
                  {frequencies.map((freq) => (
                    <button
                      key={freq.value}
                      type="button"
                      onClick={() => handleFrequencyChange(style.value, freq.value)}
                      className={cn(
                        "flex-1 px-2 py-1 text-xs rounded border transition-all",
                        getFrequency(style.value) === freq.value
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/50",
                      )}
                      title={freq.range}
                    >
                      {freq.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
