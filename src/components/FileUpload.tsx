import { FileText, Upload, X } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { nanoid } from "nanoid"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { UploadedFile } from "@/types"

interface FileUploadProps {
  value?: UploadedFile
  onChange: (file: UploadedFile | undefined) => void
  accept?: string
  label?: string
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export function FileUpload({ value, onChange, accept = ".pdf,.doc,.docx,.jpg,.jpeg,.png", label = "Customer PO" }: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFiles(files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    const dataUrl = await readAsDataUrl(file)
    onChange({ id: nanoid(8), name: file.name, mimeType: file.type || "application/octet-stream", dataUrl, uploadedAt: new Date().toISOString() })
    toast.success(`${label} uploaded`, { description: file.name })
  }

  if (value) {
    return (
      <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-border bg-surface-muted px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate text-sm text-text">{value.name}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <a href={value.dataUrl} download={value.name} className="text-xs font-medium text-primary hover:underline">
            Download
          </a>
          <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => onChange(undefined)}>
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        void handleFiles(e.dataTransfer.files)
      }}
      onClick={() => inputRef.current?.click()}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-control)] border-2 border-dashed border-border px-4 py-8 text-center transition-colors",
        dragOver && "border-primary bg-primary-soft",
      )}
    >
      <Upload className="h-6 w-6 text-text-muted" />
      <p className="text-sm text-text">
        <span className="font-medium text-primary">Click to upload</span> or drag and drop
      </p>
      <p className="text-xs text-text-muted">{label} as PDF, DOC or image</p>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />
    </div>
  )
}
