"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { Download, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { VisualizerCanvasHandle } from "./visualizer-canvas"

export type ExportFormat = "webm" | "mp4"

interface ExportControlsProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  visualizerRef: React.RefObject<VisualizerCanvasHandle | null>
  audioFile: File | null
  disabled?: boolean
}

export function ExportControls({ canvasRef, visualizerRef, audioFile, disabled }: ExportControlsProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [format, setFormat] = useState<ExportFormat>("mp4")

  const handleExport = useCallback(async () => {
    const canvas = canvasRef.current
    const visualizer = visualizerRef.current
    if (!canvas || !audioFile || !visualizer) return

    setIsExporting(true)
    setProgress(0)

    try {
      const stream = canvas.captureStream(30)

      const exportAudioContext = new AudioContext()
      const audioBuffer = await audioFile.arrayBuffer()
      const decodedAudio = await exportAudioContext.decodeAudioData(audioBuffer)

      // Create analyser for visualization data
      const exportAnalyser = exportAudioContext.createAnalyser()
      exportAnalyser.fftSize = 256

      // Create media stream destination for recording (silent to speakers)
      const dest = exportAudioContext.createMediaStreamDestination()

      // Create buffer source
      const source = exportAudioContext.createBufferSource()
      source.buffer = decodedAudio

      // Connect: source -> analyser -> destination (for recording only, NOT to speakers)
      source.connect(exportAnalyser)
      exportAnalyser.connect(dest)
      // NOTE: We do NOT connect to exportAudioContext.destination to avoid playing audio

      // Add audio track from the silent recording destination to the stream
      const audioTrack = dest.stream.getAudioTracks()[0]
      if (audioTrack) {
        stream.addTrack(audioTrack)
      }

      // Start the visualization using the export audio context's analyser
      visualizer.startExportVisualization(exportAudioContext, exportAnalyser)

      const mimeType = format === "mp4" ? "video/mp4;codecs=avc1.42E01E,mp4a.40.2" : "video/webm;codecs=vp9,opus"
      const supportedMimeType = MediaRecorder.isTypeSupported(mimeType) ? mimeType : "video/webm;codecs=vp9"

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: supportedMimeType,
        videoBitsPerSecond: 8000000,
      })

      const chunks: Blob[] = []
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data)
        }
      }

      mediaRecorder.onstop = () => {
        const actualFormat = supportedMimeType.includes("mp4") ? "mp4" : "webm"
        const blob = new Blob(chunks, { type: supportedMimeType.split(";")[0] })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `visualizer-${Date.now()}.${actualFormat}`
        a.click()
        URL.revokeObjectURL(url)
        setIsExporting(false)
        setProgress(0)
        visualizer.stopExportVisualization()
        exportAudioContext.close()
      }

      // Start the audio source and recording
      source.start(0)
      mediaRecorder.start(100)

      const duration = decodedAudio.duration * 1000
      const startTime = Date.now()

      const updateProgress = () => {
        const elapsed = Date.now() - startTime
        const currentProgress = Math.min((elapsed / duration) * 100, 100)
        setProgress(currentProgress)

        if (elapsed < duration) {
          requestAnimationFrame(updateProgress)
        }
      }
      updateProgress()

      setTimeout(() => {
        mediaRecorder.stop()
        source.stop()
      }, duration)
    } catch (error) {
      console.error("Export failed:", error)
      setIsExporting(false)
      visualizerRef.current?.stopExportVisualization()
    }
  }, [canvasRef, visualizerRef, audioFile, format])

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(["mp4", "webm"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFormat(f)}
            disabled={isExporting}
            className={cn(
              "flex-1 px-3 py-2 text-sm font-medium rounded-lg border transition-all uppercase",
              format === f
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/50",
            )}
          >
            {f}
          </button>
        ))}
      </div>

      <Button
        onClick={handleExport}
        disabled={disabled || isExporting || !audioFile}
        className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
      >
        {isExporting ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Exporting... {Math.round(progress)}%
          </>
        ) : (
          <>
            <Download className="mr-2 h-5 w-5" />
            Export Video
          </>
        )}
      </Button>

      {isExporting && (
        <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
          <div className="h-full bg-primary transition-all duration-300 ease-out" style={{ width: `${progress}%` }} />
        </div>
      )}

      <p className="text-xs text-center text-muted-foreground">
        {format === "mp4" ? "MP4 (H.264) - Best compatibility" : "WebM (VP9) - Smaller file size"}
      </p>
    </div>
  )
}
