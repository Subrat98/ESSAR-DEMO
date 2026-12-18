import { Building2, Database, Download, Hash, Landmark, RotateCcw, Save, Upload } from "lucide-react"
import { type ChangeEvent, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { PageHeader } from "@/components/PageHeader"
import { sectionBorder, SectionTitle } from "@/components/SectionHeading"
import { NUMBERING_LABELS, NUMBERING_PREFIXES } from "@/lib/numbering"
import { STORAGE_KEY, useAppStore } from "@/store"
import { INDIAN_STATES } from "@/types"
import type { IndianState, NumberingSeries } from "@/types"

const SERIES_KEYS = Object.keys(NUMBERING_PREFIXES) as NumberingSeries["key"][]

export function CompanySettingsPage() {
  const company = useAppStore((s) => s.company)
  const customPrefixes = useAppStore((s) => s.customPrefixes)
  const numberingState = useAppStore((s) => s.numberingState)
  const updateCompanySettings = useAppStore((s) => s.updateCompanySettings)
  const updateNumberingPrefix = useAppStore((s) => s.updateNumberingPrefix)
  const resetDemoData = useAppStore((s) => s.resetDemoData)
  const logAudit = useAppStore((s) => s.logAudit)

  const [form, setForm] = useState(company)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const [restoreFile, setRestoreFile] = useState<File | null>(null)
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false)
  const restoreInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => setForm(company), [company])

  function field<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => field("logoDataUrl", String(reader.result))
    reader.readAsDataURL(file)
  }

  function handleSave() {
    updateCompanySettings(form)
    toast.success("Company settings saved")
  }

  function handleDownloadBackup() {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      toast.error("No data found to back up")
      return
    }
    const blob = new Blob([raw], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `essar-crm-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    logAudit("Settings", "update", "backup", undefined, "Downloaded a full data backup")
    toast.success("Backup downloaded")
  }

  function handleRestoreFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    setRestoreFile(file)
    setRestoreConfirmOpen(true)
  }

  function handleRestoreConfirmed() {
    const file = restoreFile
    setRestoreFile(null)
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = String(reader.result)
        const parsed = JSON.parse(text)
        if (!parsed || typeof parsed !== "object" || !("state" in parsed)) {
          throw new Error("Not a recognised ESSAR CRM backup file")
        }
        localStorage.setItem(STORAGE_KEY, text)
        toast.success("Backup restored — reloading…")
        window.location.reload()
      } catch {
        toast.error("Could not restore this file — it isn't a valid ESSAR CRM backup")
      }
    }
    reader.onerror = () => toast.error("Could not read the selected file")
    reader.readAsText(file)
  }

  return (
    <div>
      <PageHeader
        title="Company & Numbering"
        description="These details flow into every quotation, invoice and printed document."
        actions={
          <div className="flex gap-2">
            <Button variant="destructive" onClick={() => setResetConfirmOpen(true)}>
              <RotateCcw className="h-4 w-4" /> Reset Demo Data
            </Button>
            <Button onClick={handleSave}>
              <Save className="h-4 w-4" /> Save Changes
            </Button>
          </div>
        }
      />

      <Card className="mb-6" style={sectionBorder("primary")}>
        <CardContent className="flex flex-col gap-5 py-5">
          <SectionTitle icon={Building2} color="primary">Company Profile</SectionTitle>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label required>Company Name</Label>
              <Input value={form.name} onChange={(e) => field("name", e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Tagline</Label>
              <Input value={form.tagline} onChange={(e) => field("tagline", e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>GSTIN</Label>
              <Input value={form.gstin} onChange={(e) => field("gstin", e.target.value.toUpperCase())} maxLength={15} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>PAN</Label>
              <Input value={form.pan} onChange={(e) => field("pan", e.target.value.toUpperCase())} maxLength={10} />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label required>Address</Label>
              <Input value={form.address.line1} onChange={(e) => field("address", { ...form.address, line1: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>City</Label>
              <Input value={form.address.city} onChange={(e) => field("address", { ...form.address, city: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>State (decides CGST+SGST vs IGST)</Label>
              <Select
                value={form.state}
                onValueChange={(v) => {
                  field("state", v as IndianState)
                  field("address", { ...form.address, state: v as IndianState })
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INDIAN_STATES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Pincode</Label>
              <Input value={form.address.pincode} onChange={(e) => field("address", { ...form.address, pincode: e.target.value })} maxLength={6} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Logo</Label>
              <div className="flex items-center gap-3">
                {form.logoDataUrl && <img src={form.logoDataUrl} alt="Logo" className="h-10 w-10 rounded object-contain" />}
                <Input type="file" accept="image/*" onChange={handleLogoUpload} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mb-6" style={sectionBorder("success")}>
        <CardContent className="flex flex-col gap-5 py-5">
          <SectionTitle icon={Landmark} color="success">Bank Details</SectionTitle>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label required>Bank Name</Label>
              <Input value={form.bankName} onChange={(e) => field("bankName", e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Branch</Label>
              <Input value={form.bankBranch} onChange={(e) => field("bankBranch", e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Account No.</Label>
              <Input value={form.bankAccountNo} onChange={(e) => field("bankAccountNo", e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>IFSC</Label>
              <Input value={form.bankIfsc} onChange={(e) => field("bankIfsc", e.target.value.toUpperCase())} />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label>Default Invoice Terms</Label>
              <Textarea value={form.invoiceTerms} onChange={(e) => field("invoiceTerms", e.target.value)} rows={3} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card style={sectionBorder("info")}>
        <CardContent className="flex flex-col gap-4 py-5">
          <div>
            <SectionTitle icon={Hash} color="info">Document Numbering</SectionTitle>
            <p className="mt-1 text-xs text-text-muted">Prefixes follow the pattern ESC/[PREFIX]/[Financial Year]/[Sequence]. Sequences reset each Indian financial year (April–March).</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {SERIES_KEYS.map((key) => {
              const prefix = customPrefixes[key] ?? NUMBERING_PREFIXES[key]
              const nextSeq = Object.entries(numberingState).filter(([k]) => k.startsWith(`${key}:`)).reduce((max, [, v]) => Math.max(max, v), 0) + 1
              return (
                <div key={key} className="flex items-center justify-between rounded-[var(--radius-control)] border border-info/15 bg-info-soft/40 px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-text">{NUMBERING_LABELS[key]}</p>
                    <p className="text-xs text-text-muted">
                      Next: ESC/{prefix}/.../{String(nextSeq).padStart(4, "0")}
                    </p>
                  </div>
                  <Input className="h-8 w-20 text-center uppercase" maxLength={4} value={prefix} onChange={(e) => updateNumberingPrefix(key, e.target.value.toUpperCase())} />
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6" style={sectionBorder("warning")}>
        <CardContent className="flex flex-col gap-4 py-5">
          <div>
            <SectionTitle icon={Database} color="warning">Data Backup</SectionTitle>
            <p className="mt-1 text-xs text-text-muted">
              All data lives in this browser's local storage. Download a backup periodically, and restore it here if needed.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleDownloadBackup}>
              <Download className="h-4 w-4" /> Download Backup
            </Button>
            <Button variant="secondary" onClick={() => restoreInputRef.current?.click()}>
              <Upload className="h-4 w-4" /> Restore from Backup
            </Button>
            <input ref={restoreInputRef} type="file" accept="application/json" className="hidden" onChange={handleRestoreFileSelected} />
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset Demo Data?"
        description="This will discard every change made in this session and restore the original seeded demo data. This cannot be undone."
        destructive
        confirmLabel="Reset Demo Data"
        onConfirm={() => {
          resetDemoData()
          toast.success("Demo data has been reset")
        }}
      />

      <ConfirmDialog
        open={restoreConfirmOpen}
        onOpenChange={(open) => {
          setRestoreConfirmOpen(open)
          if (!open) setRestoreFile(null)
        }}
        title="Restore from backup?"
        description={`This will overwrite all current data with the contents of "${restoreFile?.name ?? "the selected file"}" and reload the page. This cannot be undone.`}
        destructive
        confirmLabel="Restore & Reload"
        onConfirm={handleRestoreConfirmed}
      />
    </div>
  )
}
