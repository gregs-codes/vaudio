"use client"

import { cn } from "@/lib/utils"

interface BackgroundColorPickerProps {
  value: string
  onChange: (value: string) => void
}

const presetColors = [
  { value: "#0a0a0f", label: "Default Dark" },
  { value: "#000000", label: "Pure Black" },
  { value: "#1a1a2e", label: "Deep Purple" },
  { value: "#16213e", label: "Navy" },
  { value: "#0f3460", label: "Dark Blue" },
  { value: "#1b1b2f", label: "Midnight" },
  { value: "#2d132c", label: "Dark Magenta" },
  { value: "#190a05", label: "Dark Brown" },
]

export function BackgroundColorPicker({ value, onChange }: BackgroundColorPickerProps) {
  return (
    <div className="space-y-2">
      <div className="flex gap-2 flex-wrap">
        {presetColors.map((color) => (
          <button
            key={color.value}
            type="button"
            onClick={() => onChange(color.value)}
            className={cn(
              "w-8 h-8 rounded-lg border-2 transition-all",
              value === color.value ? "border-primary ring-2 ring-primary/30" : "border-zinc-700 hover:border-zinc-500",
            )}
            style={{ backgroundColor: color.value }}
            title={color.label}
          />
        ))}
        {/* Custom color picker */}
        <div className="relative">
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 w-8 h-8 opacity-0 cursor-pointer"
          />
          <div
            className="w-8 h-8 rounded-lg border-2 border-zinc-700 flex items-center justify-center text-xs text-muted-foreground"
            style={{
              background: `conic-gradient(red, yellow, lime, aqua, blue, magenta, red)`,
            }}
          />
        </div>
      </div>
    </div>
  )
}
