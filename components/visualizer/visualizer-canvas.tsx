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
  backgroundColor: string
  visualizerSlots: any[] | null
}

export interface VisualizerCanvasHandle {
  startExportVisualization: (
    audioContext: AudioContext,
    analyserNode: AnalyserNode,
    audioElement: HTMLAudioElement,
    exportCanvas: HTMLCanvasElement,
  ) => void
  stopExportVisualization: () => void
  getAudioFile: () => File | null
}

const getFrequencyRange = (band: FrequencyBand, bufferLength: number, sampleRate = 44100): [number, number] => {
  const binWidth = sampleRate / (bufferLength * 2)

  const freqToBin = (freq: number) => Math.round(freq / binWidth)

  const ranges: Record<FrequencyBand, [number, number]> = {
    full: [0, bufferLength],
    bass: [freqToBin(20), freqToBin(250)],
    mid: [freqToBin(250), freqToBin(2000)],
    vocal: [freqToBin(2000), freqToBin(6000)],
    treble: [freqToBin(6000), freqToBin(20000)],
  }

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

const titleSizeMap = {
  small: 0.04,
  medium: 0.06,
  large: 0.08,
}

const descSizeMap = {
  small: 0.02,
  medium: 0.03,
  large: 0.04,
}

const drawMiniVUMeter = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  meterWidth: number,
  meterHeight: number,
  amplitude: number,
) => {
  const colors = [
    "#0ff", // cyan
    "#00ffff",
    "#00e5ff",
    "#00d4ff",
    "#00c3ff",
    "#7b2cbf", // purple
    "#9d4edd",
    "#c77dff",
    "#e0aaff",
    "#ff006e", // electric pink edge
  ]

  const segmentCount = 20
  const segmentWidth = (meterWidth - 4) / segmentCount
  const segmentHeight = meterHeight - 4

  const boostedAmplitude = Math.pow(amplitude, 0.6)
  const filledSegments = Math.floor(boostedAmplitude * segmentCount * 1.2)

  ctx.fillStyle = "rgba(0, 0, 0, 0.7)"
  ctx.fillRect(x, y, meterWidth, meterHeight)

  ctx.shadowColor = "#0ff"
  ctx.shadowBlur = 15
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0

  for (let i = 0; i < segmentCount; i++) {
    const segX = x + 2 + i * segmentWidth
    const segY = y + 2

    const colorIndex = Math.min(i, colors.length - 1)
    const color = colors[colorIndex]

    if (i < filledSegments) {
      ctx.fillStyle = color
      ctx.globalAlpha = 1
      ctx.fillRect(segX + 1, segY, segmentWidth - 2, segmentHeight)

      if (i > 0 && i < filledSegments - 1) {
        ctx.fillStyle = color
        ctx.globalAlpha = 0.4
        ctx.fillRect(segX + 1, segY - 2, segmentWidth - 2, segmentHeight + 4)

        ctx.fillStyle = color
        ctx.globalAlpha = 0.15
        ctx.fillRect(segX + 1, segY - 4, segmentWidth - 2, segmentHeight + 8)
      }
    } else {
      ctx.fillStyle = color
      ctx.globalAlpha = 0.15
      ctx.fillRect(segX + 1, segY, segmentWidth - 2, segmentHeight)
    }
  }

  ctx.globalAlpha = 1
  ctx.shadowColor = "transparent"

  ctx.strokeStyle = "#0ff"
  ctx.lineWidth = 1.5
  ctx.globalAlpha = 0.8
  ctx.strokeRect(x, y, meterWidth, meterHeight)
  ctx.globalAlpha = 1
}

export const VisualizerCanvas = forwardRef<VisualizerCanvasHandle, VisualizerCanvasProps>(
  ({ audioFile, aspectRatio, styles, canvasRef, textSettings, backgroundColor, visualizerSlots }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const audioContextRef = useRef<AudioContext | null>(null)
    const analyserRef = useRef<AnalyserNode | null>(null)
    const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
    const animationRef = useRef<number>(0)
    const exportAnimationRef = useRef<number>(0)
    const exportCanvasRef = useRef<HTMLCanvasElement | null>(null)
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
        const allStyles: Exclude<VisualizerStyle, "random">[] = [
          "bars",
          "wave",
          "circular",
          "particles",
          "dancers",
          "vu",
          "spheres",
        ]
        const randomStyle = allStyles[Math.floor(Math.random() * allStyles.length)]
        resolvedStylesRef.current = [{ style: randomStyle, frequency: "full" }]
      } else {
        resolvedStylesRef.current = styles.filter((s) => s.style !== "random") as StyleConfig[]
      }
    }, [styles])

    const initAudioContext = useCallback(() => {
      if (audioContextRef.current) return

      const AudioContext =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext
      audioContextRef.current = new AudioContext()

      const analyser = audioContextRef.current.createAnalyser()
      analyser.fftSize = 2048
      analyserRef.current = analyser

      if (audioRef.current && !sourceRef.current) {
        const source = audioContextRef.current.createMediaElementSource(audioRef.current)
        source.connect(analyser)
        analyser.connect(audioContextRef.current.destination)
        sourceRef.current = source
      }
    }, [])

    useEffect(() => {
      if (!audioFile) return

      const audio = new Audio()
      audio.src = URL.createObjectURL(audioFile)
      audio.crossOrigin = "anonymous"
      audioRef.current = audio

      audio.onloadedmetadata = () => {
        setDuration(audio.duration)
      }

      audio.ontimeupdate = () => {
        setCurrentTime(audio.currentTime)
      }

      audio.onended = () => {
        setIsPlaying(false)
        cancelAnimationFrame(animationRef.current)
      }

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

    const drawCountdown = useCallback(
      (
        ctx: CanvasRenderingContext2D,
        width: number,
        height: number,
        remaining: number,
        position: TextPosition,
        amplitude: number,
      ) => {
        const minutes = Math.floor(remaining / 60)
        const seconds = Math.floor(remaining % 60)
        const timeStr = `${minutes}:${seconds.toString().padStart(2, "0")}`

        const padding = Math.min(width, height) * 0.03
        const fontSize = Math.min(width, height) * 0.035
        const vuWidth = width * 0.25
        const vuHeight = fontSize * 0.8
        const gap = 15

        ctx.save()
        ctx.font = `bold ${fontSize}px Geist Mono, monospace`
        ctx.textBaseline = "middle"

        let textX: number, textY: number, vuX: number, vuY: number

        switch (position) {
          case "top-left":
            textX = padding
            textY = padding + fontSize / 2
            vuX = padding + ctx.measureText(timeStr).width + gap
            vuY = padding + fontSize / 2 - vuHeight / 2
            ctx.textAlign = "left"
            break
          case "top-right":
            textX = width - padding
            textY = padding + fontSize / 2
            vuX = width - padding - vuWidth - gap - ctx.measureText(timeStr).width
            vuY = padding + fontSize / 2 - vuHeight / 2
            ctx.textAlign = "right"
            break
          case "bottom-left":
            textX = padding
            textY = height - padding - fontSize / 2
            vuX = padding + ctx.measureText(timeStr).width + gap
            vuY = height - padding - fontSize / 2 - vuHeight / 2
            ctx.textAlign = "left"
            break
          case "bottom-right":
            textX = width - padding
            textY = height - padding - fontSize / 2
            vuX = width - padding - vuWidth - gap - ctx.measureText(timeStr).width
            vuY = height - padding - fontSize / 2 - vuHeight / 2
            ctx.textAlign = "right"
            break
        }

        ctx.shadowColor = "#8b5cf6"
        ctx.shadowBlur = 10
        ctx.fillStyle = "rgba(255, 255, 255, 0.9)"
        ctx.fillText(timeStr, textX, textY)
        ctx.restore()

        drawMiniVUMeter(ctx, vuX, vuY, vuWidth, vuHeight, amplitude)
      },
      [],
    )

    const getColor = useCallback(
      (value: number, slotIndex: number) => {
        if (!visualizerSlots || slotIndex >= visualizerSlots.length) {
          return "#8b5cf6" // Fallback color
        }

        const slot = visualizerSlots[slotIndex]
        if (!slot || !slot.colors) {
          return "#8b5cf6" // Fallback if colors not set
        }

        const colors = slot.colors

        // Normalize value to 0-1 if needed
        const normalizedValue = Math.max(0, Math.min(1, value))

        if (normalizedValue > 0.75) {
          return colors.peak || "#ff0080"
        } else if (normalizedValue > 0.5) {
          return colors.high || "#00ffff"
        } else if (normalizedValue > 0.25) {
          return colors.mid || "#8b5cf6"
        } else {
          return colors.low || "#0080ff"
        }
      },
      [visualizerSlots],
    )

    const drawSingleVisualizer = useCallback(
      (
        ctx: CanvasRenderingContext2D,
        dataArray: Uint8Array,
        style: Exclude<VisualizerStyle, "random">,
        frequency: FrequencyBand,
        x: number,
        y: number,
        width: number,
        height: number,
        sampleRate: number,
        showLabel: boolean,
        slotIndex: number,
        getColor: (value: number, slotIndex: number) => string,
      ) => {
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, width, height)
        ctx.clip()

        const [startBin, endBin] = getFrequencyRange(frequency, dataArray.length, sampleRate)
        const filteredData = dataArray.slice(startBin, endBin)

        const time = Date.now()

        switch (style) {
          case "bars":
            drawBarsVisualizer(ctx, x, y, width, height, filteredData, slotIndex, getColor)
            break
          case "wave":
            drawWaveVisualizer(ctx, x, y, width, height, filteredData, slotIndex, getColor)
            break
          case "circular":
            drawCircularVisualizer(ctx, x, y, width, height, filteredData, time, slotIndex, getColor)
            break
          case "particles":
            drawParticlesVisualizer(ctx, x, y, width, height, filteredData, time, slotIndex, getColor)
            break
          case "dancers":
            drawDancersVisualizer(ctx, x, y, width, height, filteredData, time, slotIndex, getColor)
            break
          case "vu":
            drawVUMeterVisualizer(ctx, x, y, width, height, filteredData, slotIndex, getColor)
            break
          case "spheres":
            drawSpheresVisualizer(ctx, x, y, width, height, filteredData, time, slotIndex, getColor)
            break
        }

        if (showLabel) {
          ctx.font = "10px Geist, sans-serif"
          ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
          ctx.textAlign = "center"
          ctx.textBaseline = "bottom"
          ctx.fillText(frequencyLabels[frequency], x + width / 2, y + height - 5)
        }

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
          const titleFontSize = Math.min(width * titleSizeMap[textSettings.titleSize], 72)
          ctx.font = `bold ${titleFontSize}px ${textSettings.titleFont}`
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
          const descFontSize = Math.min(width * descSizeMap[textSettings.descriptionSize], 36)
          ctx.font = `${descFontSize}px ${textSettings.descriptionFont}`
          ctx.textAlign = "center"
          ctx.textBaseline = "middle"

          ctx.shadowColor = "#06b6d4"
          ctx.shadowBlur = 15 + avgAmplitude * 20
          ctx.fillStyle = "rgba(255, 255, 255, 0.9)"
          ctx.fillText(textSettings.description, 0, 0)

          ctx.restore()
        }

        if (textSettings.showCountdown && remaining > 0) {
          drawCountdown(ctx, width, height, remaining, textSettings.countdownPosition, avgAmplitude)
        }
      },
      [textSettings, drawCountdown],
    )

    const drawVisualizationFrame = useCallback(
      (
        analyser: AnalyserNode,
        audioElement: HTMLAudioElement | null,
        audioDuration: number,
        targetCanvas?: HTMLCanvasElement,
      ) => {
        const canvas = targetCanvas || canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext("2d")
        if (!ctx) return

        const bufferLength = analyser.frequencyBinCount
        const dataArray = new Uint8Array(bufferLength)
        analyser.getByteFrequencyData(dataArray)

        ctx.fillStyle = backgroundColor
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        const actualStyles = getActualStyles()
        const sampleRate = analyser.context.sampleRate

        const count = actualStyles.length

        if (count === 1) {
          const config = actualStyles[0]
          drawSingleVisualizer(
            ctx,
            dataArray,
            config.style as Exclude<VisualizerStyle, "random">,
            config.frequency,
            0,
            0,
            canvas.width,
            canvas.height,
            sampleRate,
            false,
            0,
            getColor,
          )
        } else if (count === 2) {
          const cellWidth = canvas.width / 2
          actualStyles.forEach((config, index) => {
            const x = index * cellWidth
            ctx.strokeStyle = "rgba(139, 92, 246, 0.2)"
            ctx.lineWidth = 1
            ctx.strokeRect(x, 0, cellWidth, canvas.height)

            drawSingleVisualizer(
              ctx,
              dataArray,
              config.style as Exclude<VisualizerStyle, "random">,
              config.frequency,
              x,
              0,
              cellWidth,
              canvas.height,
              sampleRate,
              true,
              index,
              getColor,
            )
          })
        } else if (count === 4) {
          const cellWidth = canvas.width / 2
          const cellHeight = canvas.height / 2

          actualStyles.forEach((config, index) => {
            const col = index % 2
            const row = Math.floor(index / 2)
            const x = col * cellWidth
            const y = row * cellHeight

            ctx.strokeStyle = "rgba(139, 92, 246, 0.2)"
            ctx.lineWidth = 1
            ctx.strokeRect(x, y, cellWidth, cellHeight)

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
              true,
              index,
              getColor,
            )
          })
        }

        const audioCurrentTime = audioElement?.currentTime ?? 0
        const remaining = audioDuration - audioCurrentTime
        drawTextOverlays(ctx, canvas.width, canvas.height, dataArray, remaining)
      },
      [canvasRef, getActualStyles, drawSingleVisualizer, drawTextOverlays, backgroundColor, getColor],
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
      (analyser: AnalyserNode, audioElement: HTMLAudioElement, exportCanvas: HTMLCanvasElement) => {
        exportCanvasRef.current = exportCanvas
        const audioDuration = audioElement.duration

        const animate = () => {
          drawVisualizationFrame(analyser, audioElement, audioDuration, exportCanvas)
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
        setIsPlaying(false)
      } else {
        if (audioContextRef.current?.state === "suspended") {
          await audioContextRef.current.resume()
        }
        await audioRef.current.play()
        setIsPlaying(true)
        if (analyserRef.current) {
          startPlaybackAnimation(analyserRef.current)
        }
      }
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

    useImperativeHandle(ref, () => ({
      startExportVisualization: (
        audioContext: AudioContext,
        analyserNode: AnalyserNode,
        audioElement: HTMLAudioElement,
        exportCanvas: HTMLCanvasElement,
      ) => {
        startExportAnimation(analyserNode, audioElement, exportCanvas)
      },
      stopExportVisualization: () => {
        cancelAnimationFrame(exportAnimationRef.current)
        exportCanvasRef.current = null
      },
      getAudioFile: () => audioFile,
    }))

    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return

      const ctx = canvas.getContext("2d")
      if (!ctx) return

      ctx.fillStyle = backgroundColor
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.fillStyle = "rgba(139, 92, 246, 0.3)"
      ctx.font = "16px Geist, sans-serif"
      ctx.textAlign = "center"
      ctx.fillText(audioFile ? "Press play to start" : "Upload audio to begin", canvas.width / 2, canvas.height / 2)
    }, [canvasRef, audioFile, backgroundColor])

    const dimensions = aspectRatio === "16:9" ? { width: 1280, height: 720 } : { width: 720, height: 1280 }

    return (
      <div className="space-y-3">
        <div
          ref={containerRef}
          className={cn(
            "relative rounded-xl overflow-hidden border border-border/50 bg-card/30",
            aspectRatio === "16:9" ? "aspect-video" : "aspect-[9/16] max-h-[500px] mx-auto",
          )}
        >
          <canvas
            ref={canvasRef}
            width={dimensions.width}
            height={dimensions.height}
            className="w-full h-full object-contain"
          />
        </div>

        {audioFile && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card/50 border border-border/50">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={togglePlay}>
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            </Button>

            <span className="text-xs text-muted-foreground w-10 tabular-nums">{formatTime(currentTime)}</span>

            <Slider
              value={[currentTime]}
              max={duration || 100}
              step={0.1}
              onValueChange={handleSeek}
              className="flex-1"
            />

            <span className="text-xs text-muted-foreground w-10 tabular-nums">{formatTime(duration)}</span>

            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setIsMuted(!isMuted)}>
              {isMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
            </Button>

            <Slider
              value={[isMuted ? 0 : volume]}
              max={1}
              step={0.01}
              onValueChange={(v) => setVolume(v[0])}
              className="w-16"
            />
          </div>
        )}
      </div>
    )
  },
)

VisualizerCanvas.displayName = "VisualizerCanvas"

const drawBarsVisualizer = (
  ctx: CanvasRenderingContext2D,
  offsetX: number,
  offsetY: number,
  width: number,
  height: number,
  dataArray: Uint8Array,
  slotIndex: number,
  getColor: (value: number, slotIndex: number) => string,
) => {
  const barCount = Math.min(64, dataArray.length)
  const barWidth = width / barCount
  const barGap = 2

  for (let i = 0; i < barCount; i++) {
    const value = dataArray[Math.floor((i / barCount) * dataArray.length)] / 255
    const barHeight = value * height * 0.8

    const color = getColor(value, slotIndex)
    ctx.fillStyle = color
    ctx.fillRect(offsetX + i * barWidth + barGap / 2, offsetY + height - barHeight, barWidth - barGap, barHeight)
  }
}

const drawWaveVisualizer = (
  ctx: CanvasRenderingContext2D,
  offsetX: number,
  offsetY: number,
  width: number,
  height: number,
  dataArray: Uint8Array,
  slotIndex: number,
  getColor: (value: number, slotIndex: number) => string,
) => {
  ctx.beginPath()
  ctx.moveTo(offsetX, offsetY + height / 2)

  const sliceWidth = width / dataArray.length

  for (let i = 0; i < dataArray.length; i++) {
    const value = dataArray[i] / 255
    const y = offsetY + height / 2 + (value - 0.5) * height * 0.8

    if (i === 0) {
      ctx.moveTo(offsetX, y)
    } else {
      ctx.lineTo(offsetX + i * sliceWidth, y)
    }
  }

  const avgValue = dataArray.reduce((a, b) => a + b, 0) / dataArray.length / 255
  const strokeColor = getColor(avgValue, slotIndex)
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = 3
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.stroke()

  ctx.globalAlpha = 0.3
  ctx.lineTo(offsetX + width, offsetY + height)
  ctx.lineTo(offsetX, offsetY + height)
  ctx.closePath()
  ctx.fillStyle = strokeColor
  ctx.fill()
  ctx.globalAlpha = 1
}

const drawCircularVisualizer = (
  ctx: CanvasRenderingContext2D,
  offsetX: number,
  offsetY: number,
  width: number,
  height: number,
  dataArray: Uint8Array,
  time: number,
  slotIndex: number,
  getColor: (value: number, slotIndex: number) => string,
) => {
  const centerX = offsetX + width / 2
  const centerY = offsetY + height / 2
  const radius = Math.min(width, height) * 0.3
  const barCount = Math.min(64, dataArray.length)

  for (let i = 0; i < barCount; i++) {
    const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2 + time * 0.0005
    const value = dataArray[Math.floor((i / barCount) * dataArray.length)] / 255
    const barHeight = value * radius * 0.8

    const x1 = centerX + Math.cos(angle) * radius
    const y1 = centerY + Math.sin(angle) * radius
    const x2 = centerX + Math.cos(angle) * (radius + barHeight)
    const y2 = centerY + Math.sin(angle) * (radius + barHeight)

    const color = getColor(value, slotIndex)
    ctx.strokeStyle = color
    ctx.lineWidth = (Math.PI * 2 * radius) / barCount - 2
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
}

const drawParticlesVisualizer = (
  ctx: CanvasRenderingContext2D,
  offsetX: number,
  offsetY: number,
  width: number,
  height: number,
  dataArray: Uint8Array,
  time: number,
  slotIndex: number,
  getColor: (value: number, slotIndex: number) => string,
) => {
  const particleCount = 50

  for (let i = 0; i < particleCount; i++) {
    const seed = i * 1000
    const x = offsetX + ((Math.sin(seed + time * 0.001) + 1) / 2) * width
    const y = offsetY + ((Math.cos(seed * 1.5 + time * 0.0008) + 1) / 2) * height
    const dataIndex = Math.floor((i / particleCount) * dataArray.length)
    const value = dataArray[dataIndex] / 255
    const size = 3 + value * 15

    const color = getColor(value, slotIndex)
    const avgValue = dataArray.reduce((a, b) => a + b, 0) / dataArray.length / 255
    const alpha = 0.3 + avgValue * 0.5

    // Parse hex color and add alpha
    const r = Number.parseInt(color.slice(1, 3), 16)
    const g = Number.parseInt(color.slice(3, 5), 16)
    const b = Number.parseInt(color.slice(5, 7), 16)

    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.5})`
    ctx.lineWidth = 1
    ctx.stroke()
  }
}

const drawDancersVisualizer = (
  ctx: CanvasRenderingContext2D,
  offsetX: number,
  offsetY: number,
  width: number,
  height: number,
  dataArray: Uint8Array,
  time: number,
  slotIndex: number,
  getColor: (value: number, slotIndex: number) => string,
) => {
  const dancerCount = 5
  const avgValue = dataArray.reduce((a, b) => a + b, 0) / dataArray.length

  for (let i = 0; i < dancerCount; i++) {
    const dataIndex = Math.floor((i / dancerCount) * dataArray.length)
    const value = dataArray[dataIndex]
    const bounce = (value / 255) * 30

    const x = offsetX + (width / (dancerCount + 1)) * (i + 1)
    const baseY = offsetY + height * 0.7
    const y = baseY - bounce

    const headRadius = Math.min(width, height) * 0.03
    const bodyLength = Math.min(width, height) * 0.12
    const limbLength = Math.min(width, height) * 0.08

    const hue = 270 + (i / dancerCount) * 60
    ctx.strokeStyle = `hsla(${hue}, 80%, 60%, 0.9)`
    ctx.fillStyle = `hsla(${hue}, 80%, 60%, 0.9)`
    ctx.lineWidth = 3
    ctx.lineCap = "round"

    ctx.beginPath()
    ctx.arc(x, y, headRadius, 0, Math.PI * 2)
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(x, y + headRadius)
    ctx.lineTo(x, y + headRadius + bodyLength)
    ctx.stroke()

    const armAngle = Math.sin(time * 0.005 + i) * 0.5 + (value / 255) * 0.5
    ctx.beginPath()
    ctx.moveTo(x, y + headRadius + bodyLength * 0.3)
    ctx.lineTo(x - Math.cos(armAngle) * limbLength, y + headRadius + bodyLength * 0.3 - Math.sin(armAngle) * limbLength)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(x, y + headRadius + bodyLength * 0.3)
    ctx.lineTo(x + Math.cos(armAngle) * limbLength, y + headRadius + bodyLength * 0.3 - Math.sin(armAngle) * limbLength)
    ctx.stroke()

    const legAngle = Math.sin(time * 0.006 + i + 1) * 0.4
    ctx.beginPath()
    ctx.moveTo(x, y + headRadius + bodyLength)
    ctx.lineTo(x - Math.sin(legAngle) * limbLength, y + headRadius + bodyLength + Math.cos(legAngle) * limbLength)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(x, y + headRadius + bodyLength)
    ctx.lineTo(x + Math.sin(legAngle) * limbLength, y + headRadius + bodyLength + Math.cos(legAngle) * limbLength)
    ctx.stroke()
  }
}

const drawVUMeterVisualizer = (
  ctx: CanvasRenderingContext2D,
  offsetX: number,
  offsetY: number,
  width: number,
  height: number,
  dataArray: Uint8Array,
  slotIndex: number,
  getColor: (value: number, slotIndex: number) => string,
) => {
  const avgValue = dataArray.reduce((a, b) => a + b, 0) / dataArray.length / 255
  const meterWidth = width * 0.8
  const meterHeight = height * 0.15
  const meterX = offsetX + (width - meterWidth) / 2
  const meterY = offsetY + (height - meterHeight) / 2

  ctx.fillStyle = "rgba(0, 0, 0, 0.5)"
  ctx.fillRect(meterX, meterY, meterWidth, meterHeight)

  const segments = 20
  const segmentWidth = meterWidth / segments - 2

  for (let i = 0; i < segments; i++) {
    const threshold = i / segments
    const isActive = avgValue > threshold

    const color = isActive ? "#22c55e" : "rgba(34, 197, 94, 0.2)"
    ctx.fillStyle = color
    ctx.fillRect(meterX + i * (segmentWidth + 2) + 2, meterY + 2, segmentWidth, meterHeight - 4)
  }
}

const drawSpheresVisualizer = (
  ctx: CanvasRenderingContext2D,
  offsetX: number,
  offsetY: number,
  width: number,
  height: number,
  dataArray: Uint8Array,
  time: number,
  slotIndex: number,
  getColor: (value: number, slotIndex: number) => string,
) => {
  const numSpheres = 6
  const centerX = offsetX + width / 2
  const centerY = offsetY + height / 2

  for (let i = 0; i < numSpheres; i++) {
    const angle = (i / numSpheres) * Math.PI * 2 + time * 0.001
    const dataValue = dataArray[Math.floor((i / numSpheres) * dataArray.length)]
    const radius = Math.max(10, (dataValue / 255) * Math.min(width, height) * 0.12)
    const distance = Math.min(width, height) * 0.2 + (dataValue / 255) * Math.min(width, height) * 0.15

    const x = centerX + Math.cos(angle) * distance
    const y = centerY + Math.sin(angle) * distance

    const gradient = ctx.createRadialGradient(x - 5, y - 5, 0, x, y, radius)
    gradient.addColorStop(0, `hsl(${270 + (i / numSpheres) * 60}, 80%, 70%)`)
    gradient.addColorStop(1, `hsl(${270 + (i / numSpheres) * 60}, 80%, 30%)`)

    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = `hsl(${270 + (i / numSpheres) * 60}, 80%, 50%)`
    ctx.lineWidth = 2
    ctx.globalAlpha = 0.3
    ctx.stroke()
    ctx.globalAlpha = 1
  }
}
