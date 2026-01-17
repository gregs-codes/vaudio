"use client"

import type React from "react"

import { useCallback } from "react"
import { Upload, Music } from "lucide-react"
import { cn } from "@/lib/utils"

interface FileUploaderProps {
  onFileSelect: (file: File) => void
  currentFile: File | null
}

export function FileUploader({ onFileSelect, currentFile }: FileUploaderProps) {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      const file = e.dataTransfer.files[0]
      if (file && (file.type === "audio/wav" || file.type === "audio/mpeg" || file.type === "audio/mp3")) {
        onFileSelect(file)
      }
    },
    [onFileSelect],
  )

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) {
        onFileSelect(file)
      }
    },
    [onFileSelect],
  )

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      className={cn(
        "relative group cursor-pointer rounded-xl border-2 border-dashed border-border/50 p-8 transition-all duration-300",
        "hover:border-primary/50 hover:bg-primary/5",
        "backdrop-blur-sm bg-card/30",
        currentFile && "border-primary/30 bg-primary/10",
      )}
    >
      <input
        type="file"
        accept=".wav,.mp3,audio/wav,audio/mpeg"
        onChange={handleFileInput}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <div className="flex flex-col items-center gap-4 text-center">
        {currentFile ? (
          <>
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
              <Music className="w-8 h-8 text-primary" />
            </div>
            <div>
              <p className="font-medium text-foreground">{currentFile.name}</p>
              <p className="text-sm text-muted-foreground mt-1">{(currentFile.size / (1024 * 1024)).toFixed(2)} MB</p>
            </div>
            <p className="text-xs text-muted-foreground">Drop another file to replace</p>
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-full bg-secondary/50 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
              <Upload className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <div>
              <p className="font-medium text-foreground">Drop your audio file here</p>
              <p className="text-sm text-muted-foreground mt-1">or click to browse</p>
            </div>
            <p className="text-xs text-muted-foreground">Supports WAV and MP3 formats</p>
          </>
        )}
      </div>
    </div>
  )
}
