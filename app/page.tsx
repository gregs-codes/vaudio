"use client"

import { useState, useRef } from "react"
import { FileUploader } from "@/components/visualizer/file-uploader"
import { AspectRatioSelector, type AspectRatio } from "@/components/visualizer/aspect-ratio-selector"
import { VisualizerStylePicker, type VisualizerSlot } from "@/components/visualizer/visualizer-style-picker"
import { VisualizerCanvas, type VisualizerCanvasHandle } from "@/components/visualizer/visualizer-canvas"
import { ExportControls } from "@/components/visualizer/export-controls"
import { TextOverlayControls, type TextOverlaySettings } from "@/components/visualizer/text-overlay-controls"
import { BackgroundColorPicker } from "@/components/visualizer/background-color-picker"
import { Sparkles, Pause, Play, VolumeX, Volume2 } from "lucide-react"
import { Slider } from "@/components/ui/slider"

export default function VisualizerPage() {
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9")
  const [visualizerSlots, setVisualizerSlots] = useState<VisualizerSlot[]>([
    {
      id: "slot-0",
      style: "bars",
      frequency: "full",
      peakColor: "#ff00ff",
      highColor: "#00ffff",
      midColor: "#00ff00",
      lowColor: "#ff0000",
    },
  ])
  const [backgroundColor, setBackgroundColor] = useState("#0a0a0f")
  const [isExporting, setIsExporting] = useState(false)
  const [textSettings, setTextSettings] = useState<TextOverlaySettings>({ text: "", color: "#ffffff", fontSize: 16 })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const visualizerRef = useRef<VisualizerCanvasHandle>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isMuted, setIsMuted] = useState(false)

  const handleAudioLoad = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration)
    }
  }

  const handleAudioTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Decorative gradient background */}
      <div className="fixed inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5 pointer-events-none" />

      <div className="relative max-w-6xl mx-auto px-4 py-6">
        <header className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary mb-3">
            <Sparkles className="w-3 h-3" />
            <span className="text-xs font-medium">Audio Visualizer Generator</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2 text-balance">
            Transform Audio Into
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              {" "}
              Stunning Visuals
            </span>
          </h1>
        </header>

        <div className="grid lg:grid-cols-[1fr,320px] gap-6">
          {/* Main Preview Area */}
          <div className="space-y-4">
            <VisualizerCanvas
              ref={visualizerRef}
              audioFile={audioFile}
              aspectRatio={aspectRatio}
              styles={visualizerSlots.map((slot) => ({ style: slot.style, frequency: slot.frequency }))}
              canvasRef={canvasRef}
              textSettings={textSettings}
              backgroundColor={backgroundColor}
              frequencyColors={{
                peak: visualizerSlots[0]?.peakColor || "#ff00ff",
                high: visualizerSlots[0]?.highColor || "#00ffff",
                mid: visualizerSlots[0]?.midColor || "#00ff00",
                low: visualizerSlots[0]?.lowColor || "#ff0000",
              }}
            />

            {/* Player - Below preview */}
            {audioFile && (
              <div
                className="p-3 rounded-lg border border-border/50 bg-card/30"
                style={{ pointerEvents: isExporting ? "none" : "auto", opacity: isExporting ? 0.5 : 1 }}
              >
                <audio
                  ref={audioRef}
                  src={URL.createObjectURL(audioFile)}
                  onLoadedMetadata={handleAudioLoad}
                  onTimeUpdate={handleAudioTimeUpdate}
                  muted={isMuted}
                />
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      if (audioRef.current) {
                        if (isPlaying) {
                          audioRef.current.pause()
                        } else {
                          audioRef.current.play()
                        }
                        setIsPlaying(!isPlaying)
                      }
                    }}
                    className="p-2 rounded hover:bg-primary/20 transition"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <Slider
                    value={[currentTime]}
                    max={duration}
                    step={0.1}
                    onValueChange={([val]) => {
                      if (audioRef.current) {
                        audioRef.current.currentTime = val
                      }
                    }}
                    className="flex-1"
                  />
                  <button onClick={() => setIsMuted(!isMuted)} className="p-2 rounded hover:bg-primary/20 transition">
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Controls Sidebar */}
          <div
            className="space-y-4"
            style={{ pointerEvents: isExporting ? "none" : "auto", opacity: isExporting ? 0.5 : 1 }}
          >
            {/* Upload Section */}
            <section className="space-y-2">
              <h2 className="text-sm font-medium text-foreground">Audio File</h2>
              <FileUploader onFileSelect={setAudioFile} currentFile={audioFile} disabled={isExporting} />
            </section>

            {/* Aspect Ratio Section */}
            <section className="space-y-2">
              <h2 className="text-sm font-medium text-foreground">Aspect Ratio</h2>
              <AspectRatioSelector value={aspectRatio} onChange={setAspectRatio} disabled={isExporting} />
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-medium text-foreground">Background Color</h2>
              <BackgroundColorPicker value={backgroundColor} onChange={setBackgroundColor} disabled={isExporting} />
            </section>

            {/* Visualizer Style Section */}
            <section className="space-y-2">
              <h2 className="text-sm font-medium text-foreground">Visualizers</h2>
              <VisualizerStylePicker slots={visualizerSlots} onChange={setVisualizerSlots} />
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-medium text-foreground">Text Overlay</h2>
              <TextOverlayControls settings={textSettings} onChange={setTextSettings} disabled={isExporting} />
            </section>

            {/* Export Section */}
            <section className="space-y-2">
              <h2 className="text-sm font-medium text-foreground">Export</h2>
              <ExportControls
                canvasRef={canvasRef}
                visualizerRef={visualizerRef}
                audioFile={audioFile}
                disabled={!audioFile || isExporting}
                onExportStateChange={setIsExporting}
              />
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
