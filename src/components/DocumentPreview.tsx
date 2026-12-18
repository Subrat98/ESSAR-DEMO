import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { UploadedFile } from "@/types"

export function DocumentPreview({ file, open, onOpenChange }: { file: UploadedFile | undefined; open: boolean; onOpenChange: (open: boolean) => void }) {
  if (!file) return null
  const isImage = file.mimeType.startsWith("image/")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader className="flex-row items-center justify-between">
          <DialogTitle>{file.name}</DialogTitle>
        </DialogHeader>
        <div className="h-[60vh] overflow-hidden rounded-[var(--radius-control)] border border-border bg-surface-muted">
          {isImage ? (
            <img src={file.dataUrl} alt={file.name} className="h-full w-full object-contain" />
          ) : (
            <object data={file.dataUrl} type={file.mimeType} className="h-full w-full">
              <div className="flex h-full items-center justify-center text-sm text-text-muted">Preview unavailable — download to view.</div>
            </object>
          )}
        </div>
        <div className="mt-4 flex justify-end">
          <Button asChild variant="secondary">
            <a href={file.dataUrl} download={file.name}>
              <Download className="h-4 w-4" />
              Download
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
