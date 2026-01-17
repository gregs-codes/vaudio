"use client"

import { useState, useRef } from "react"
import { FileUploader } from "@/components/visualizer/file-uploader"
import { AspectRatioSelector, type AspectRatio } from "@/components/visualizer/aspect-ratio-selector"
import { VisualizerStylePicker, type VisualizerStyle } from "@/components/visualizer/visualizer-style-picker"
import { VisualizerCanvas, type VisualizerCanvasHandle } from "@/components/visualizer/visualizer-canvas"
import { ExportControls } from "@/components/visualizer/export-controls"
import { TextOverlayControls, type TextOverlaySettings } from "@/components/visualizer/text-overlay-controls"
import { Sparkles } from "lucide-react"

export default function VisualizerPage() {
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9")
  const [visualizerStyles, setVisualizerStyles] = useState<VisualizerStyle[]>(["bars"])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const visualizerRef = useRef<VisualizerCanvasHandle>(null)

  const [textSettings, setTextSettings] = useState<TextOverlaySettings>({
    title: "",
    description: "",
    showTitle: false,
    showDescription: false,
    titleEffect: "float-pulse",
    descriptionEffect: "pulse",
  })

  return (
    <div className="min-h-screen bg-background">
      {/* Decorative gradient background */}
      <div className="fixed inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5 pointer-events-none" />

      <div className="relative max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <header className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary mb-6">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm font-medium">Audio Visualizer Generator</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4 text-balance">
            Transform Your Audio Into
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              {" "}
              Stunning Visuals
            </span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto text-pretty">
            Upload your music, choose visualization styles, and export beautiful videos for your content.
          </p>
        </header>

        <div className="grid lg:grid-cols-[1fr,340px] gap-8">
          {/* Main Preview Area */}
          <div className="space-y-6">
            <VisualizerCanvas
              ref={visualizerRef}
              audioFile={audioFile}
              aspectRatio={aspectRatio}
              styles={visualizerStyles}
              canvasRef={canvasRef}
              textSettings={textSettings}
            />
          </div>

          {/* Controls Sidebar */}
          <div className="space-y-6">
            {/* Upload Section */}
            <section className="space-y-3">
              <h2 className="text-sm font-medium text-foreground">Audio File</h2>
              <FileUploader onFileSelect={setAudioFile} currentFile={audioFile} />
            </section>

            {/* Aspect Ratio Section */}
            <section className="space-y-3">
              <h2 className="text-sm font-medium text-foreground">Aspect Ratio</h2>
              <AspectRatioSelector value={aspectRatio} onChange={setAspectRatio} />
            </section>

            {/* Visualizer Style Section */}
            <section className="space-y-3">
              <h2 className="text-sm font-medium text-foreground">Visualizer Styles</h2>
              <VisualizerStylePicker value={visualizerStyles} onChange={setVisualizerStyles} />
            </section>

            <section className="space-y-3">
              <h2 className="text-sm font-medium text-foreground">Text Overlay</h2>
              <TextOverlayControls settings={textSettings} onChange={setTextSettings} />
            </section>

            {/* Export Section */}
            <section className="space-y-3">
              <h2 className="text-sm font-medium text-foreground">Export</h2>
              <ExportControls
                canvasRef={canvasRef}
                visualizerRef={visualizerRef}
                audioFile={audioFile}
                disabled={!audioFile}
              />
            </section>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-16 text-center text-sm text-muted-foreground">
          <p>Built with Web Audio API and Canvas</p>
        </footer>
      </div>
    </div>
  )
}
