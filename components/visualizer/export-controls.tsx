"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { Download, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { VisualizerCanvasHandle } from "./visualizer-canvas"

export type ExportFormat = "webm" | "mp4"
export type VideoQuality = "high" | "medium" | "low"
export type AudioQuality = "high" | "medium" | "low"
export type ExportResolution = "360p" | "480p" | "720p" | "1080p"

interface ExportControlsProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  visualizerRef: React.RefObject<VisualizerCanvasHandle | null>
  audioFile: File | null
  disabled?: boolean
  onExportStateChange?: (isExporting: boolean) => void
}

const QUALITY_SETTINGS = {
  video: {
    high: 8000000,
    medium: 4000000,
    low: 2000000,
  },
  audio: {
    high: 192000,
    medium: 128000,
    low: 64000,
  },
}

const RESOLUTION_SETTINGS = {
  "360p": { width: 640, height: 360 },
  "480p": { width: 854, height: 480 },
  "720p": { width: 1280, height: 720 },
  "1080p": { width: 1920, height: 1080 },
}

export function ExportControls({
  canvasRef,
  visualizerRef,
  audioFile,
  disabled,
  onExportStateChange,
}: ExportControlsProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [format, setFormat] = useState<ExportFormat>("webm")
  const [videoQuality, setVideoQuality] = useState<VideoQuality>("high")
  const [audioQuality, setAudioQuality] = useState<AudioQuality>("high")
  const [resolution, setResolution] = useState<ExportResolution>("720p")

  const handleExport = useCallback(async () => {
    const sourceCanvas = canvasRef.current
    const visualizer = visualizerRef.current
    if (!sourceCanvas || !audioFile || !visualizer) return

    setIsExporting(true)
    onExportStateChange?.(true)
    setProgress(0)

    try {
      const resSettings = RESOLUTION_SETTINGS[resolution]
      const exportCanvas = document.createElement("canvas")
      exportCanvas.width = resSettings.width
      exportCanvas.height = resSettings.height

      const videoStream = exportCanvas.captureStream(30)

      const exportAudioContext = new AudioContext()
      const exportAnalyser = exportAudioContext.createAnalyser()
      exportAnalyser.fftSize = 2048

      const arrayBuffer = await audioFile.arrayBuffer()
      const audioBuffer = await exportAudioContext.decodeAudioData(arrayBuffer)

      const bufferSource = exportAudioContext.createBufferSource()
      bufferSource.buffer = audioBuffer
      bufferSource.connect(exportAnalyser)

      const audioDestination = exportAudioContext.createMediaStreamDestination()
      bufferSource.connect(audioDestination)
      // NOTE: We do NOT connect to exportAudioContext.destination - this keeps it silent!

      const fakeAudioElement = {
        currentTime: 0,
        duration: audioBuffer.duration,
      } as HTMLAudioElement

      const combinedStream = new MediaStream()
      videoStream.getVideoTracks().forEach((track) => combinedStream.addTrack(track))
      audioDestination.stream.getAudioTracks().forEach((track) => combinedStream.addTrack(track))

      visualizer.startExportVisualization(exportAudioContext, exportAnalyser, fakeAudioElement, exportCanvas)

      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm"

      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: QUALITY_SETTINGS.video[videoQuality],
        audioBitsPerSecond: QUALITY_SETTINGS.audio[audioQuality],
      })

      const chunks: Blob[] = []
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data)
        }
      }

      const duration = audioBuffer.duration * 1000
      const startTime = Date.now()

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `visualizer-${Date.now()}.webm`
        a.click()
        URL.revokeObjectURL(url)
        setIsExporting(false)
        onExportStateChange?.(false)
        setProgress(0)
        visualizer.stopExportVisualization()
        exportAudioContext.close()
      }

      mediaRecorder.start(100)
      bufferSource.start(0)

      const updateProgress = () => {
        const elapsed = Date.now() - startTime
        const currentProgress = Math.min((elapsed / duration) * 100, 100)
        setProgress(currentProgress)

        // Update fake audio element time for countdown display
        ;(fakeAudioElement as { currentTime: number }).currentTime = elapsed / 1000

        if (elapsed < duration) {
          requestAnimationFrame(updateProgress)
        }
      }
      updateProgress()

      bufferSource.onended = () => {
        setTimeout(() => {
          if (mediaRecorder.state === "recording") {
            mediaRecorder.stop()
          }
        }, 100)
      }

      setTimeout(() => {
        if (mediaRecorder.state === "recording") {
          mediaRecorder.stop()
          bufferSource.stop()
        }
      }, duration + 1000)
    } catch (error) {
      console.error("[v0] Export failed:", error)
      setIsExporting(false)
      onExportStateChange?.(false)
      visualizerRef.current?.stopExportVisualization()
    }
  }, [canvasRef, visualizerRef, audioFile, videoQuality, audioQuality, resolution, onExportStateChange])

  return (
    <div className="space-y-4">
      {/* Format Selection - simplified to just WebM since MP4 has issues */}
      <div className="flex gap-2">
        <button
          onClick={() => setFormat("webm")}
          disabled={isExporting}
          className={cn(
            "flex-1 px-3 py-2 text-sm font-medium rounded-lg border transition-all uppercase",
            "border-primary bg-primary/10 text-foreground",
          )}
        >
          WebM
        </button>
      </div>

      {/* Resolution Selection */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">Resolution</label>
        <div className="grid grid-cols-2 gap-2">
          {(["360p", "480p", "720p", "1080p"] as const).map((res) => (
            <button
              key={res}
              onClick={() => setResolution(res)}
              disabled={isExporting}
              className={cn(
                "px-3 py-2 text-xs font-medium rounded-lg border transition-all",
                resolution === res
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/50",
              )}
            >
              {res}
            </button>
          ))}
        </div>
      </div>

      {/* Video Quality Selection */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">Video Quality</label>
        <div className="grid grid-cols-3 gap-2">
          {(["low", "medium", "high"] as const).map((q) => (
            <button
              key={q}
              onClick={() => setVideoQuality(q)}
              disabled={isExporting}
              className={cn(
                "px-3 py-2 text-xs font-medium rounded-lg border transition-all capitalize",
                videoQuality === q
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/50",
              )}
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Audio Quality Selection */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">Audio Quality</label>
        <div className="grid grid-cols-3 gap-2">
          {(["low", "medium", "high"] as const).map((q) => (
            <button
              key={q}
              onClick={() => setAudioQuality(q)}
              disabled={isExporting}
              className={cn(
                "px-3 py-2 text-xs font-medium rounded-lg border transition-all capitalize",
                audioQuality === q
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border/50 bg-card/30 text-muted-foreground hover:bg-card/50",
              )}
            >
              {q}
            </button>
          ))}
        </div>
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

      <p className="text-xs text-center text-muted-foreground">WebM (VP8/Opus) - Good quality, wide compatibility</p>
    </div>
  )
}
