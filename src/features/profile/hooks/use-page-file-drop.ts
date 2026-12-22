'use client'

import { useEffect, useEffectEvent, useState } from 'react'

const DRAGGED_FILES_TYPE = 'Files'

export function usePageFileDrop(onDrop: (file: File) => void): boolean {
  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const handleDragOver = useEffectEvent((event: DragEvent) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    setIsDraggingFile(true)
  })
  const handleDragLeave = useEffectEvent((event: DragEvent) => {
    if (event.relatedTarget === null) setIsDraggingFile(false)
  })
  const handleDrop = useEffectEvent((event: DragEvent) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    setIsDraggingFile(false)
    const file = event.dataTransfer?.files[0]
    if (file !== undefined) onDrop(file)
  })
  useEffect(() => {
    const listeners = new AbortController()
    const { signal } = listeners
    window.addEventListener(
      'dragover',
      (event) => {
        handleDragOver(event)
      },
      { signal },
    )
    window.addEventListener(
      'dragleave',
      (event) => {
        handleDragLeave(event)
      },
      { signal },
    )
    window.addEventListener(
      'drop',
      (event) => {
        handleDrop(event)
      },
      { signal },
    )
    return () => {
      listeners.abort()
    }
  }, [])
  return isDraggingFile
}

function hasFiles(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes(DRAGGED_FILES_TYPE) ?? false
}
