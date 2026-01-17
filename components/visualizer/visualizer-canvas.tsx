"use client"

import type React from "react"

import { useEffect, useRef, useCallback, useState, useImperativeHandle, forwardRef } from "react"
import { Play, Pause, Volume2, VolumeX } from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { AspectRatio } from "./aspect-ratio-selector"
import type { VisualizerStyle } from "./visualizer-style-picker"
import type { TextOverlaySettings } from "./text-overlay-controls"

interface VisualizerCanvasProps {
  audioFile: File | null
  aspectRatio: AspectRatio
  styles: VisualizerStyle[]
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  textSettings: TextOverlaySettings
}

export interface VisualizerCanvasHandle {
  startExportVisualization: (audioContext: AudioContext, analyserNode: AnalyserNode) => void
  stopExportVisualization: () => void
  getAudioFile: () => File | null
}

export const VisualizerCanvas = forwardRef<VisualizerCanvasHandle, VisualizerCanvasProps>(
  ({ audioFile, aspectRatio, styles, canvasRef, textSettings }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const audioContextRef = useRef<AudioContext | null>(null)
    const analyserRef = useRef<AnalyserNode | null>(null)
    const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
    const animationRef = useRef<number>(0)
    const exportAnimationRef = useRef<number>(0)
    const [isPlaying, setIsPlaying] = useState(false)
    const [volume, setVolume] = useState(0.7)
    const [isMuted, setIsMuted] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const resolvedStylesRef = useRef<Exclude<VisualizerStyle, "random">[]>(["bars"])

    const getActualStyles = useCallback((): Exclude<VisualizerStyle, "random">[] => {
      if (styles.includes("random")) {
        return resolvedStylesRef.current
      }
      return styles.filter((s) => s !== "random") as Exclude<VisualizerStyle, "random">[]
    }, [styles])

    useEffect(() => {
      if (styles.includes("random")) {
        const allStyles: Exclude<VisualizerStyle, "random">[] = ["bars", "wave", "circular", "particles"]
        const count = Math.floor(Math.random() * 2) + 1
        const shuffled = allStyles.sort(() => Math.random() - 0.5)
        resolvedStylesRef.current = shuffled.slice(0, count)
      }
    }, [styles, audioFile])

    useEffect(() => {
      if (!audioFile) return

      const audio = new Audio()
      audio.src = URL.createObjectURL(audioFile)
      audioRef.current = audio

      audio.addEventListener("loadedmetadata", () => {
        setDuration(audio.duration)
      })

      audio.addEventListener("timeupdate", () => {
        setCurrentTime(audio.currentTime)
      })

      audio.addEventListener("ended", () => {
        setIsPlaying(false)
      })

      return () => {
        audio.pause()
        URL.revokeObjectURL(audio.src)
        cancelAnimationFrame(animationRef.current)
      }
    }, [audioFile])

    useEffect(() => {
      if (audioRef.current) {
        audioRef.current.volume = isMuted ? 0 : volume
      }
    }, [volume, isMuted])

    const initAudioContext = useCallback(() => {
      if (!audioRef.current || audioContextRef.current) return

      const audioContext = new AudioContext()
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      const source = audioContext.createMediaElementSource(audioRef.current)
      source.connect(analyser)
      analyser.connect(audioContext.destination)

      audioContextRef.current = audioContext
      analyserRef.current = analyser
      sourceRef.current = source
    }, [])

    const drawSingleVisualizer = useCallback(
      (
        ctx: CanvasRenderingContext2D,
        dataArray: Uint8Array,
        style: Exclude<VisualizerStyle, "random">,
        x: number,
        y: number,
        width: number,
        height: number,
      ) => {
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, width, height)
        ctx.clip()

        const bufferLength = dataArray.length

        switch (style) {
          case "bars": {
            const barWidth = width / bufferLength
            for (let i = 0; i < bufferLength; i++) {
              const barHeight = (dataArray[i] / 255) * height * 0.8
              const bx = x + i * barWidth
              const by = y + height - barHeight

              const barGradient = ctx.createLinearGradient(bx, by, bx, y + height)
              barGradient.addColorStop(0, "#8b5cf6")
              barGradient.addColorStop(1, "#06b6d4")
              ctx.fillStyle = barGradient
              ctx.fillRect(bx, by, barWidth - 1, barHeight)
            }
            break
          }

          case "wave": {
            ctx.beginPath()
            const gradient = ctx.createLinearGradient(x, y, x + width, y + height)
            gradient.addColorStop(0, "#8b5cf6")
            gradient.addColorStop(0.5, "#06b6d4")
            gradient.addColorStop(1, "#ec4899")
            ctx.strokeStyle = gradient
            ctx.lineWidth = 3
            const sliceWidth = width / bufferLength
            let wx = x
            for (let i = 0; i < bufferLength; i++) {
              const v = dataArray[i] / 255
              const wy = y + height / 2 + (v - 0.5) * height * 0.8

              if (i === 0) {
                ctx.moveTo(wx, wy)
              } else {
                ctx.lineTo(wx, wy)
              }
              wx += sliceWidth
            }
            ctx.stroke()

            ctx.beginPath()
            ctx.strokeStyle = "rgba(6, 182, 212, 0.3)"
            ctx.lineWidth = 8
            wx = x
            for (let i = 0; i < bufferLength; i++) {
              const v = dataArray[i] / 255
              const wy = y + height / 2 + (v - 0.5) * height * 0.6

              if (i === 0) {
                ctx.moveTo(wx, wy)
              } else {
                ctx.lineTo(wx, wy)
              }
              wx += sliceWidth
            }
            ctx.stroke()
            break
          }

          case "circular": {
            const centerX = x + width / 2
            const centerY = y + height / 2
            const radius = Math.min(width, height) * 0.3

            for (let i = 0; i < bufferLength; i++) {
              const angle = (i / bufferLength) * Math.PI * 2
              const amplitude = (dataArray[i] / 255) * radius
              const x1 = centerX + Math.cos(angle) * radius
              const y1 = centerY + Math.sin(angle) * radius
              const x2 = centerX + Math.cos(angle) * (radius + amplitude)
              const y2 = centerY + Math.sin(angle) * (radius + amplitude)

              ctx.beginPath()
              ctx.strokeStyle = `hsl(${(i / bufferLength) * 60 + 260}, 80%, 60%)`
              ctx.lineWidth = 2
              ctx.moveTo(x1, y1)
              ctx.lineTo(x2, y2)
              ctx.stroke()
            }

            ctx.beginPath()
            ctx.arc(centerX, centerY, radius * 0.3, 0, Math.PI * 2)
            ctx.fillStyle = "rgba(139, 92, 246, 0.3)"
            ctx.fill()
            break
          }

          case "particles": {
            const particleCount = 100
            for (let i = 0; i < particleCount; i++) {
              const freqIndex = Math.floor((i / particleCount) * bufferLength)
              const amplitude = dataArray[freqIndex] / 255

              const px = x + (i / particleCount) * width
              const baseY = y + height / 2
              const py = baseY + Math.sin(i * 0.5 + Date.now() * 0.002) * amplitude * height * 0.3
              const size = amplitude * 8 + 2

              ctx.beginPath()
              ctx.arc(px, py, size, 0, Math.PI * 2)
              ctx.fillStyle = `hsla(${(i / particleCount) * 60 + 260}, 80%, 60%, ${amplitude * 0.8 + 0.2})`
              ctx.fill()

              if (amplitude > 0.5) {
                ctx.beginPath()
                ctx.arc(px, py, size * 2, 0, Math.PI * 2)
                ctx.fillStyle = `hsla(${(i / particleCount) * 60 + 260}, 80%, 60%, 0.1)`
                ctx.fill()
              }
            }
            break
          }
        }

        ctx.restore()
      },
      [],
    )

    const drawTextOverlays = useCallback(
      (ctx: CanvasRenderingContext2D, width: number, height: number, dataArray: Uint8Array) => {
        const time = Date.now() * 0.001
        const avgAmplitude = dataArray.reduce((a, b) => a + b, 0) / dataArray.length / 255

        if (textSettings.showTitle && textSettings.title) {
          ctx.save()
          let titleY = height * 0.15
          let scale = 1

          if (textSettings.titleEffect === "float" || textSettings.titleEffect === "float-pulse") {
            titleY += Math.sin(time * 0.8) * 15
          }
          if (textSettings.titleEffect === "pulse" || textSettings.titleEffect === "float-pulse") {
            scale = 1 + avgAmplitude * 0.15
          }

          ctx.translate(width / 2, titleY)
          ctx.scale(scale, scale)
          ctx.font = `bold ${Math.min(width * 0.06, 48)}px Geist, sans-serif`
          ctx.textAlign = "center"
          ctx.textBaseline = "middle"

          ctx.shadowColor = "#8b5cf6"
          ctx.shadowBlur = 20 + avgAmplitude * 30
          ctx.fillStyle = "#ffffff"
          ctx.fillText(textSettings.title, 0, 0)

          ctx.restore()
        }

        if (textSettings.showDescription && textSettings.description) {
          ctx.save()
          let descY = height * 0.85
          let scale = 1

          if (textSettings.descriptionEffect === "float" || textSettings.descriptionEffect === "float-pulse") {
            descY += Math.sin(time * 0.6 + 1) * 10
          }
          if (textSettings.descriptionEffect === "pulse" || textSettings.descriptionEffect === "float-pulse") {
            scale = 1 + avgAmplitude * 0.1
          }

          ctx.translate(width / 2, descY)
          ctx.scale(scale, scale)
          ctx.font = `${Math.min(width * 0.03, 24)}px Geist, sans-serif`
          ctx.textAlign = "center"
          ctx.textBaseline = "middle"

          ctx.shadowColor = "#06b6d4"
          ctx.shadowBlur = 15 + avgAmplitude * 20
          ctx.fillStyle = "rgba(255, 255, 255, 0.9)"
          ctx.fillText(textSettings.description, 0, 0)

          ctx.restore()
        }
      },
      [textSettings],
    )

    const drawVisualizationWithAnalyser = useCallback(
      (analyser: AnalyserNode, isExportMode = false) => {
        const canvas = canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext("2d")
        if (!ctx) return

        const bufferLength = analyser.frequencyBinCount
        const dataArray = new Uint8Array(bufferLength)
        analyser.getByteFrequencyData(dataArray)

        const actualStyles = getActualStyles()

        ctx.fillStyle = "rgba(10, 10, 15, 0.85)"
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        const count = actualStyles.length
        let cols = 1
        let rows = 1

        if (count === 2) {
          cols = 2
          rows = 1
        } else if (count === 3 || count === 4) {
          cols = 2
          rows = 2
        }

        const cellWidth = canvas.width / cols
        const cellHeight = canvas.height / rows

        actualStyles.forEach((style, index) => {
          const col = index % cols
          const row = Math.floor(index / cols)
          const x = col * cellWidth
          const y = row * cellHeight

          if (count > 1) {
            ctx.strokeStyle = "rgba(139, 92, 246, 0.2)"
            ctx.lineWidth = 1
            ctx.strokeRect(x, y, cellWidth, cellHeight)
          }

          drawSingleVisualizer(ctx, dataArray, style, x, y, cellWidth, cellHeight)
        })

        drawTextOverlays(ctx, canvas.width, canvas.height, dataArray)

        if (isExportMode) {
          exportAnimationRef.current = requestAnimationFrame(() => drawVisualizationWithAnalyser(analyser, true))
        } else {
          animationRef.current = requestAnimationFrame(() => drawVisualizationWithAnalyser(analyser, false))
        }
      },
      [canvasRef, getActualStyles, drawSingleVisualizer, drawTextOverlays],
    )

    const togglePlay = useCallback(async () => {
      if (!audioRef.current) return

      initAudioContext()

      if (isPlaying) {
        audioRef.current.pause()
        cancelAnimationFrame(animationRef.current)
      } else {
        await audioRef.current.play()
        if (analyserRef.current) {
          drawVisualizationWithAnalyser(analyserRef.current, false)
        }
      }
      setIsPlaying(!isPlaying)
    }, [isPlaying, initAudioContext, drawVisualizationWithAnalyser])

    const handleSeek = useCallback((value: number[]) => {
      if (audioRef.current) {
        audioRef.current.currentTime = value[0]
        setCurrentTime(value[0])
      }
    }, [])

    const formatTime = (time: number) => {
      const minutes = Math.floor(time / 60)
      const seconds = Math.floor(time % 60)
      return `${minutes}:${seconds.toString().padStart(2, "0")}`
    }

    useImperativeHandle(
      ref,
      () => ({
        startExportVisualization: (audioContext: AudioContext, analyserNode: AnalyserNode) => {
          // Start drawing using the provided analyser (from export audio context)
          drawVisualizationWithAnalyser(analyserNode, true)
        },
        stopExportVisualization: () => {
          cancelAnimationFrame(exportAnimationRef.current)
        },
        getAudioFile: () => audioFile,
      }),
      [drawVisualizationWithAnalyser, audioFile],
    )

    useEffect(() => {
      const canvas = canvasRef.current
      const container = containerRef.current
      if (!canvas || !container) return

      const resizeCanvas = () => {
        const containerWidth = container.clientWidth
        let width: number
        let height: number

        if (aspectRatio === "16:9") {
          width = containerWidth
          height = containerWidth * (9 / 16)
        } else {
          height = Math.min(containerWidth * (16 / 9), 600)
          width = height * (9 / 16)
        }

        canvas.width = width
        canvas.height = height
      }

      resizeCanvas()
      window.addEventListener("resize", resizeCanvas)
      return () => window.removeEventListener("resize", resizeCanvas)
    }, [aspectRatio, canvasRef])

    useEffect(() => {
      if (!audioFile || isPlaying) return
      const canvas = canvasRef.current
      if (!canvas) return

      const ctx = canvas.getContext("2d")
      if (!ctx) return

      ctx.fillStyle = "rgba(10, 10, 15, 1)"
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
      gradient.addColorStop(0, "rgba(139, 92, 246, 0.1)")
      gradient.addColorStop(1, "rgba(6, 182, 212, 0.1)")
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.fillStyle = "rgba(139, 92, 246, 0.3)"
      ctx.font = "16px Geist, sans-serif"
      ctx.textAlign = "center"
      ctx.fillText("Press play to start visualization", canvas.width / 2, canvas.height / 2)
    }, [audioFile, canvasRef, isPlaying])

    return (
      <div className="space-y-4">
        <div
          ref={containerRef}
          className={cn(
            "relative rounded-xl overflow-hidden border border-border/50 backdrop-blur-sm bg-card/30",
            aspectRatio === "9:16" && "flex justify-center",
          )}
        >
          <canvas
            ref={canvasRef}
            className="block"
            style={{ background: "linear-gradient(135deg, #0a0a0f 0%, #1a1025 100%)" }}
          />
          {!audioFile && (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
              <p>Upload an audio file to start</p>
            </div>
          )}
        </div>

        {audioFile && (
          <div className="flex items-center gap-4 p-4 rounded-xl border border-border/50 backdrop-blur-sm bg-card/30">
            <Button
              size="icon"
              variant="ghost"
              onClick={togglePlay}
              className="h-10 w-10 rounded-full bg-primary/20 hover:bg-primary/30 text-primary"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
            </Button>

            <span className="text-sm text-muted-foreground w-12 text-right font-mono">{formatTime(currentTime)}</span>

            <Slider
              value={[currentTime]}
              max={duration || 100}
              step={0.1}
              onValueChange={handleSeek}
              className="flex-1"
            />

            <span className="text-sm text-muted-foreground w-12 font-mono">{formatTime(duration)}</span>

            <Button
              size="icon"
              variant="ghost"
              onClick={() => setIsMuted(!isMuted)}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </Button>

            <Slider
              value={[isMuted ? 0 : volume]}
              max={1}
              step={0.01}
              onValueChange={(v) => {
                setVolume(v[0])
                setIsMuted(false)
              }}
              className="w-20"
            />
          </div>
        )}
      </div>
    )
  },
)

VisualizerCanvas.displayName = "VisualizerCanvas"
