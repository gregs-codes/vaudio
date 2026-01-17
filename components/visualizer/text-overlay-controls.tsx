"use client"

import type React from "react"

import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { useState } from "react"

export type TextPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right"

export interface TextOverlaySettings {
  title: string
  description: string
  showTitle: boolean
  showDescription: boolean
  titleEffect: "none" | "float" | "pulse" | "float-pulse"
  descriptionEffect: "none" | "float" | "pulse" | "float-pulse"
  showCountdown: boolean
  countdownPosition: TextPosition
  titleFont: string
  descriptionFont: string
  titleSize: "small" | "medium" | "large"
  descriptionSize: "small" | "medium" | "large"
}

interface TextOverlayControlsProps {
  settings: TextOverlaySettings
  onChange: (settings: TextOverlaySettings) => void
}

const effects = [
  { value: "none", label: "None" },
  { value: "float", label: "Float" },
  { value: "pulse", label: "Pulse" },
  { value: "float-pulse", label: "Both" },
] as const

const positions = [
  { value: "top-left", label: "TL" },
  { value: "top-right", label: "TR" },
  { value: "bottom-left", label: "BL" },
  { value: "bottom-right", label: "BR" },
] as const

const fonts = [
  { value: "Geist, sans-serif", label: "Geist" },
  { value: "Georgia, serif", label: "Serif" },
  { value: "Geist Mono, monospace", label: "Mono" },
  { value: "Impact, sans-serif", label: "Impact" },
] as const

const sizes = [
  { value: "small", label: "S" },
  { value: "medium", label: "M" },
  { value: "large", label: "L" },
] as const

export function TextOverlayControls({ settings, onChange }: TextOverlayControlsProps) {
  const [localTitle, setLocalTitle] = useState(settings.title)
  const [localDescription, setLocalDescription] = useState(settings.description)

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setLocalTitle(value)
    onChange({ ...settings, title: value })
  }

  const handleDescChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setLocalDescription(value)
    onChange({ ...settings, description: value })
  }

  return (
    <div className="space-y-4">
      {/* Title Section */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <Switch
            checked={settings.showTitle}
            onCheckedChange={(checked) => onChange({ ...settings, showTitle: checked })}
          />
          <Label className="text-sm font-medium">Title</Label>
        </div>
        {settings.showTitle && (
          <>
            <input
              type="text"
              placeholder="Enter title..."
              value={localTitle}
              onChange={handleTitleChange}
              className="w-full px-3 py-2 text-sm rounded-lg bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500"
            />
            <div className="flex gap-2">
              <select
                value={settings.titleFont}
                onChange={(e) => onChange({ ...settings, titleFont: e.target.value })}
                className="flex-1 px-2 py-1.5 text-xs rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
              >
                {fonts.map((font) => (
                  <option key={font.value} value={font.value}>
                    {font.label}
                  </option>
                ))}
              </select>
              <div className="flex gap-1">
                {sizes.map((size) => (
                  <button
                    key={size.value}
                    type="button"
                    onClick={() => onChange({ ...settings, titleSize: size.value })}
                    className={cn(
                      "px-2 py-1.5 text-xs rounded-lg border transition-all",
                      settings.titleSize === size.value
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/50",
                    )}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-1">
              {effects.map((effect) => (
                <button
                  key={effect.value}
                  type="button"
                  onClick={() => onChange({ ...settings, titleEffect: effect.value })}
                  className={cn(
                    "flex-1 px-2 py-1.5 text-xs rounded-lg border transition-all",
                    settings.titleEffect === effect.value
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/50",
                  )}
                >
                  {effect.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Description Section */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <Switch
            checked={settings.showDescription}
            onCheckedChange={(checked) => onChange({ ...settings, showDescription: checked })}
          />
          <Label className="text-sm font-medium">Description</Label>
        </div>
        {settings.showDescription && (
          <>
            <input
              type="text"
              placeholder="Enter description..."
              value={localDescription}
              onChange={handleDescChange}
              className="w-full px-3 py-2 text-sm rounded-lg bg-zinc-900 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500"
            />
            <div className="flex gap-2">
              <select
                value={settings.descriptionFont}
                onChange={(e) => onChange({ ...settings, descriptionFont: e.target.value })}
                className="flex-1 px-2 py-1.5 text-xs rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
              >
                {fonts.map((font) => (
                  <option key={font.value} value={font.value}>
                    {font.label}
                  </option>
                ))}
              </select>
              <div className="flex gap-1">
                {sizes.map((size) => (
                  <button
                    key={size.value}
                    type="button"
                    onClick={() => onChange({ ...settings, descriptionSize: size.value })}
                    className={cn(
                      "px-2 py-1.5 text-xs rounded-lg border transition-all",
                      settings.descriptionSize === size.value
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/50",
                    )}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-1">
              {effects.map((effect) => (
                <button
                  key={effect.value}
                  type="button"
                  onClick={() => onChange({ ...settings, descriptionEffect: effect.value })}
                  className={cn(
                    "flex-1 px-2 py-1.5 text-xs rounded-lg border transition-all",
                    settings.descriptionEffect === effect.value
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/50",
                  )}
                >
                  {effect.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Countdown Section */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <Switch
            checked={settings.showCountdown}
            onCheckedChange={(checked) => onChange({ ...settings, showCountdown: checked })}
          />
          <Label className="text-sm font-medium">Countdown Timer</Label>
        </div>
        {settings.showCountdown && (
          <div className="space-y-2">
            <span className="text-xs text-muted-foreground">Position</span>
            <div className="flex gap-1">
              {positions.map((pos) => (
                <button
                  key={pos.value}
                  type="button"
                  onClick={() => onChange({ ...settings, countdownPosition: pos.value })}
                  className={cn(
                    "flex-1 px-2 py-1.5 text-xs rounded-lg border transition-all",
                    settings.countdownPosition === pos.value
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/50",
                  )}
                >
                  {pos.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
