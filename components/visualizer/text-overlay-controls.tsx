"use client"

import type React from "react"

import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

export interface TextOverlaySettings {
  title: string
  description: string
  showTitle: boolean
  showDescription: boolean
  titleEffect: "none" | "float" | "pulse" | "float-pulse"
  descriptionEffect: "none" | "float" | "pulse" | "float-pulse"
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

export function TextOverlayControls({ settings, onChange }: TextOverlayControlsProps) {
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    console.log("[v0] Title input changed:", newValue)
    onChange({ ...settings, title: newValue })
  }

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    console.log("[v0] Description input changed:", newValue)
    onChange({ ...settings, description: newValue })
  }

  return (
    <div className="space-y-4">
      {/* Title Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="title-input" className="text-sm font-medium">
            Title
          </Label>
          <Switch
            id="show-title"
            checked={settings.showTitle}
            onCheckedChange={(checked) => onChange({ ...settings, showTitle: checked })}
          />
        </div>
        {settings.showTitle && (
          <>
            <input
              id="title-input"
              type="text"
              placeholder="Enter title..."
              defaultValue={settings.title}
              onBlur={handleTitleChange}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleTitleChange(e as unknown as React.ChangeEvent<HTMLInputElement>)
                }
              }}
              onChange={handleTitleChange}
              autoComplete="off"
              className="w-full px-3 py-2 text-sm rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
            />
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
        <div className="flex items-center justify-between">
          <Label htmlFor="description-input" className="text-sm font-medium">
            Description
          </Label>
          <Switch
            id="show-description"
            checked={settings.showDescription}
            onCheckedChange={(checked) => onChange({ ...settings, showDescription: checked })}
          />
        </div>
        {settings.showDescription && (
          <>
            <input
              id="description-input"
              type="text"
              placeholder="Enter description..."
              defaultValue={settings.description}
              onBlur={handleDescriptionChange}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleDescriptionChange(e as unknown as React.ChangeEvent<HTMLInputElement>)
                }
              }}
              onChange={handleDescriptionChange}
              autoComplete="off"
              className="w-full px-3 py-2 text-sm rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
            />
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
    </div>
  )
}
