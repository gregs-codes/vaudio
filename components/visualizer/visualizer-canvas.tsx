"use client"

import type React from "react"

import { useEffect, useRef, useCallback, useState, useImperativeHandle, forwardRef } from "react"
import { Play, Pause, Volume2, VolumeX } from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { AspectRatio } from "./aspect-ratio-selector"
import type { StyleConfig, VisualizerStyle, FrequencyBand } from "./visualizer-style-picker"
import type { TextOverlaySettings, TextPosition } from "./text-overlay-controls"

interface VisualizerCanvasProps {
  audioFile: File | null
  aspectRatio: AspectRatio
  styles: StyleConfig[]
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  textSettings: TextOverlaySettings
}

export interface VisualizerCanvasHandle {
  startExportVisualization: (
    audioContext: AudioContext,
    analyserNode: AnalyserNode,
    audioElement: HTMLAudioElement,
  ) => void
  stopExportVisualization: () => void
  getAudioFile: () => File | null
}

// Using 2048 FFT size for better frequency resolution
const getFrequencyRange = (band: FrequencyBand, bufferLength: number, sampleRate = 44100): [number, number] => {
  // Each bin represents: sampleRate / fftSize Hz
  // With fftSize=2048, sampleRate=44100: each bin ≈ 21.5Hz
  // bufferLength = fftSize/2 = 1024 bins
  const binWidth = sampleRate / (bufferLength * 2) // Hz per bin

  const freqToBin = (freq: number) => Math.round(freq / binWidth)

  const ranges: Record<FrequencyBand, [number, number]> = {
    full: [0, bufferLength],
    bass: [freqToBin(20), freqToBin(250)], // 20-250Hz (sub-bass + bass)
    mid: [freqToBin(250), freqToBin(2000)], // 250-2000Hz (low-mid + mid)
    vocal: [freqToBin(2000), freqToBin(6000)], // 2000-6000Hz (upper-mid, vocals)
    treble: [freqToBin(6000), freqToBin(20000)], // 6000-20000Hz (presence + brilliance)
  }

  // Clamp to valid range
  const [start, end] = ranges[band]
  return [Math.max(0, start), Math.min(bufferLength, end)]
}

const frequencyLabels: Record<FrequencyBand, string> = {
  full: "FULL SPECTRUM",
  bass: "BASS (20-250Hz)",
  mid: "MID (250Hz-2kHz)",
  vocal: "VOCAL (2k-6kHz)",
  treble: "TREBLE (6k-20kHz)",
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
    const exportAudioRef = useRef<HTMLAudioElement | null>(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const [volume, setVolume] = useState(0.7)
    const [isMuted, setIsMuted] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const resolvedStylesRef = useRef<StyleConfig[]>([{ style: "bars", frequency: "full" }])

    const getActualStyles = useCallback((): StyleConfig[] => {
      if (styles.some((s) => s.style === "random")) {
        return resolvedStylesRef.current
      }
      return styles.filter((s) => s.style !== "random")
    }, [styles])

    useEffect(() => {
      if (styles.some((s) => s.style === "random")) {
        const allStyles: Exclude<VisualizerStyle, "random">[] = ["bars", "wave", "circular", "particles", "vu-meter"]
        const allFreqs: FrequencyBand[] = ["full", "bass", "mid", "vocal", "treble"]
        const count = Math.floor(Math.random() * 2) + 1
        const shuffled = allStyles.sort(() => Math.random() - 0.5)
        resolvedStylesRef.current = shuffled.slice(0, count).map((style) => ({
          style,
          frequency: allFreqs[Math.floor(Math.random() * allFreqs.length)],
        }))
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
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = 0.8
      const source = audioContext.createMediaElementSource(audioRef.current)
      source.connect(analyser)
      analyser.connect(audioContext.destination)

      audioContextRef.current = audioContext
      analyserRef.current = analyser
      sourceRef.current = source
    }, [])

    const drawVUMeter = useCallback(
      (
        ctx: CanvasRenderingContext2D,
        dataArray: Uint8Array,
        x: number,
        y: number,
        width: number,
        height: number,
        band: FrequencyBand,
        sampleRate: number,
      ) => {
        const [start, end] = getFrequencyRange(band, dataArray.length, sampleRate)
        const rangeData = dataArray.slice(start, Math.max(start + 1, end))
        const avg = rangeData.length > 0 ? rangeData.reduce((a, b) => a + b, 0) / rangeData.length / 255 : 0

        const meterWidth = width * 0.8
        const meterHeight = height * 0.15
        const meterX = x + (width - meterWidth) / 2
        const meterY = y + height / 2 - meterHeight / 2

        ctx.fillStyle = "rgba(0, 0, 0, 0.5)"
        ctx.fillRect(meterX, meterY, meterWidth, meterHeight)

        const segments = 20
        const segmentWidth = meterWidth / segments - 2
        for (let i = 0; i < segments; i++) {
          const segmentX = meterX + i * (segmentWidth + 2)
          const threshold = i / segments
          const active = avg > threshold

          let color: string
          if (i < segments * 0.6) {
            color = active ? "#22c55e" : "rgba(34, 197, 94, 0.2)"
          } else if (i < segments * 0.85) {
            color = active ? "#eab308" : "rgba(234, 179, 8, 0.2)"
          } else {
            color = active ? "#ef4444" : "rgba(239, 68, 68, 0.2)"
          }

          ctx.fillStyle = color
          ctx.fillRect(segmentX, meterY + 2, segmentWidth, meterHeight - 4)
        }

        ctx.fillStyle = "#ffffff"
        const peakX = meterX + avg * meterWidth - 2
        ctx.fillRect(peakX, meterY, 4, meterHeight)

        ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
        ctx.font = "10px Geist, sans-serif"
        ctx.textAlign = "left"
        ctx.fillText("-20", meterX, meterY + meterHeight + 15)
        ctx.textAlign = "center"
        ctx.fillText("-10", meterX + meterWidth * 0.5, meterY + meterHeight + 15)
        ctx.textAlign = "right"
        ctx.fillText("0 dB", meterX + meterWidth, meterY + meterHeight + 15)
      },
      [],
    )

    const drawFrequencyLabel = useCallback(
      (
        ctx: CanvasRenderingContext2D,
        x: number,
        y: number,
        width: number,
        height: number,
        frequency: FrequencyBand,
      ) => {
        ctx.save()
        ctx.fillStyle = "rgba(139, 92, 246, 0.8)"
        ctx.font = "bold 10px Geist, sans-serif"
        ctx.textAlign = "center"
        ctx.textBaseline = "bottom"
        ctx.fillText(frequencyLabels[frequency], x + width / 2, y + height - 8)
        ctx.restore()
      },
      [],
    )

    const drawSingleVisualizer = useCallback(
      (
        ctx: CanvasRenderingContext2D,
        fullDataArray: Uint8Array,
        style: Exclude<VisualizerStyle, "random">,
        frequency: FrequencyBand,
        x: number,
        y: number,
        width: number,
        height: number,
        sampleRate: number,
        showLabel: boolean,
      ) => {
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, width, height)
        ctx.clip()

        const [start, end] = getFrequencyRange(frequency, fullDataArray.length, sampleRate)
        const dataArray = fullDataArray.slice(start, Math.max(start + 1, end))
        const bufferLength = dataArray.length

        if (style === "vu-meter") {
          drawVUMeter(ctx, fullDataArray, x, y, width, height, frequency, sampleRate)
          if (showLabel) {
            drawFrequencyLabel(ctx, x, y, width, height, frequency)
          }
          ctx.restore()
          return
        }

        switch (style) {
          case "bars": {
            const barCount = Math.min(bufferLength, 64)
            const barWidth = width / barCount
            for (let i = 0; i < barCount; i++) {
              const dataIndex = Math.floor((i / barCount) * bufferLength)
              const barHeight = (dataArray[dataIndex] / 255) * height * 0.75
              const bx = x + i * barWidth
              const by = y + height - barHeight - 25

              const barGradient = ctx.createLinearGradient(bx, by, bx, y + height - 25)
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
              const wy = y + height / 2 + (v - 0.5) * height * 0.7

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
              const wy = y + height / 2 + (v - 0.5) * height * 0.5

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
            const centerY = y + height / 2 - 15
            const radius = Math.min(width, height - 30) * 0.3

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
            const particleCount = Math.min(100, bufferLength * 2)
            for (let i = 0; i < particleCount; i++) {
              const freqIndex = Math.floor((i / particleCount) * bufferLength)
              const amplitude = dataArray[freqIndex] / 255

              const px = x + (i / particleCount) * width
              const baseY = y + (height - 25) / 2
              const py = baseY + Math.sin(i * 0.5 + Date.now() * 0.002) * amplitude * (height - 25) * 0.3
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

        if (showLabel) {
          drawFrequencyLabel(ctx, x, y, width, height, frequency)
        }

        ctx.restore()
      },
      [drawVUMeter, drawFrequencyLabel],
    )

    const drawCountdown = useCallback(
      (ctx: CanvasRenderingContext2D, width: number, height: number, remaining: number, position: TextPosition) => {
        const minutes = Math.floor(remaining / 60)
        const seconds = Math.floor(remaining % 60)
        const timeStr = `-${minutes}:${seconds.toString().padStart(2, "0")}`

        ctx.save()
        ctx.font = "bold 24px Geist Mono, monospace"

        const padding = 20
        let tx: number
        let ty: number

        switch (position) {
          case "top-left":
            tx = padding
            ty = padding + 24
            ctx.textAlign = "left"
            break
          case "top-right":
            tx = width - padding
            ty = padding + 24
            ctx.textAlign = "right"
            break
          case "bottom-left":
            tx = padding
            ty = height - padding
            ctx.textAlign = "left"
            break
          case "bottom-right":
            tx = width - padding
            ty = height - padding
            ctx.textAlign = "right"
            break
        }

        ctx.shadowColor = "#8b5cf6"
        ctx.shadowBlur = 10
        ctx.fillStyle = "rgba(255, 255, 255, 0.9)"
        ctx.fillText(timeStr, tx, ty)
        ctx.restore()
      },
      [],
    )

    const drawTextOverlays = useCallback(
      (ctx: CanvasRenderingContext2D, width: number, height: number, dataArray: Uint8Array, remaining: number) => {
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

        if (textSettings.showCountdown && remaining > 0) {
          drawCountdown(ctx, width, height, remaining, textSettings.countdownPosition)
        }
      },
      [textSettings, drawCountdown],
    )

    const drawVisualizationFrame = useCallback(
      (analyser: AnalyserNode, audioElement: HTMLAudioElement | null, audioDuration: number) => {
        const canvas = canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext("2d")
        if (!ctx) return

        const bufferLength = analyser.frequencyBinCount
        const dataArray = new Uint8Array(bufferLength)
        analyser.getByteFrequencyData(dataArray)

        const actualStyles = getActualStyles()
        const sampleRate = analyser.context.sampleRate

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

        actualStyles.forEach((config, index) => {
          const col = index % cols
          const row = Math.floor(index / cols)
          const x = col * cellWidth
          const y = row * cellHeight

          if (count > 1) {
            ctx.strokeStyle = "rgba(139, 92, 246, 0.2)"
            ctx.lineWidth = 1
            ctx.strokeRect(x, y, cellWidth, cellHeight)
          }

          drawSingleVisualizer(
            ctx,
            dataArray,
            config.style as Exclude<VisualizerStyle, "random">,
            config.frequency,
            x,
            y,
            cellWidth,
            cellHeight,
            sampleRate,
            count > 1,
          )
        })

        const audioCurrentTime = audioElement?.currentTime ?? 0
        const remaining = audioDuration - audioCurrentTime
        drawTextOverlays(ctx, canvas.width, canvas.height, dataArray, remaining)
      },
      [canvasRef, getActualStyles, drawSingleVisualizer, drawTextOverlays],
    )

    const startPlaybackAnimation = useCallback(
      (analyser: AnalyserNode) => {
        const animate = () => {
          drawVisualizationFrame(analyser, audioRef.current, duration)
          animationRef.current = requestAnimationFrame(animate)
        }
        animate()
      },
      [drawVisualizationFrame, duration],
    )

    const startExportAnimation = useCallback(
      (analyser: AnalyserNode, audioElement: HTMLAudioElement) => {
        exportAudioRef.current = audioElement
        const audioDuration = audioElement.duration

        const animate = () => {
          drawVisualizationFrame(analyser, audioElement, audioDuration)
          exportAnimationRef.current = requestAnimationFrame(animate)
        }
        animate()
      },
      [drawVisualizationFrame],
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
          startPlaybackAnimation(analyserRef.current)
        }
      }
      setIsPlaying(!isPlaying)
    }, [isPlaying, initAudioContext, startPlaybackAnimation])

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
        startExportVisualization: (
          audioContext: AudioContext,
          analyserNode: AnalyserNode,
          audioElement: HTMLAudioElement,
        ) => {
          startExportAnimation(analyserNode, audioElement)
        },
        stopExportVisualization: () => {
          cancelAnimationFrame(exportAnimationRef.current)
          exportAudioRef.current = null
        },
        getAudioFile: () => audioFile,
      }),
      [startExportAnimation, audioFile],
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
      if (!audioFile) {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext("2d")
        if (!ctx) return

        ctx.fillStyle = "#0a0a0f"
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        ctx.fillStyle = "rgba(139, 92, 246, 0.3)"
        ctx.font = "16px Geist, sans-serif"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText("Upload audio to start", canvas.width / 2, canvas.height / 2)
      }
    }, [audioFile, canvasRef])

    return (
      <div className="space-y-3">
        <div
          ref={containerRef}
          className={cn(
            "relative rounded-xl overflow-hidden border border-border/50 bg-black/50",
            aspectRatio === "9:16" && "flex justify-center",
          )}
        >
          <canvas ref={canvasRef} className="block" />
        </div>

        {audioFile && (
          <div className="flex items-center gap-3 p-2 rounded-lg bg-card/30 border border-border/50">
            <Button onClick={togglePlay} variant="ghost" size="icon" className="h-8 w-8 shrink-0">
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>

            <span className="text-xs text-muted-foreground w-10 shrink-0">{formatTime(currentTime)}</span>

            <Slider
              value={[currentTime]}
              max={duration || 100}
              step={0.1}
              onValueChange={handleSeek}
              className="flex-1"
            />

            <span className="text-xs text-muted-foreground w-10 shrink-0">{formatTime(duration)}</span>

            <Button onClick={() => setIsMuted(!isMuted)} variant="ghost" size="icon" className="h-8 w-8 shrink-0">
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </Button>

            <Slider
              value={[isMuted ? 0 : volume]}
              max={1}
              step={0.01}
              onValueChange={(value) => setVolume(value[0])}
              className="w-16 shrink-0"
            />
          </div>
        )}
      </div>
    )
  },
)

VisualizerCanvas.displayName = "VisualizerCanvas"
