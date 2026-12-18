import type { ColumnDef } from "@tanstack/react-table"
import { useMemo, useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DataTable } from "@/components/DataTable"
import { PageHeader } from "@/components/PageHeader"
import { exportToExcel } from "@/lib/exporters"
import { formatDateTime } from "@/lib/formatters"
import { useAppStore } from "@/store"
import type { AuditLogEntry } from "@/types"

interface Row extends AuditLogEntry {
  userName: string
}

export function AuditLogPage() {
  const auditLog = useAppStore((s) => s.auditLog)
  const users = useAppStore((s) => s.users)
  const [moduleFilter, setModuleFilter] = useState("all")

  const modules = useMemo(() => Array.from(new Set(auditLog.map((a) => a.module))).sort(), [auditLog])

  const rows: Row[] = useMemo(
    () =>
      auditLog
        .filter((a) => moduleFilter === "all" || a.module === moduleFilter)
        .map((a) => ({ ...a, userName: users.find((u) => u.id === a.userId)?.name ?? "System" })),
    [auditLog, users, moduleFilter],
  )

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: "timestamp", header: "Timestamp", cell: ({ row }) => formatDateTime(row.original.timestamp) },
    { accessorKey: "userName", header: "User" },
    { accessorKey: "module", header: "Module" },
    { accessorKey: "action", header: "Action", cell: ({ row }) => <span className="capitalize">{row.original.action.replace("_", " ")}</span> },
    { accessorKey: "recordNumber", header: "Record" },
    { accessorKey: "summary", header: "Summary" },
  ]

  return (
    <div>
      <PageHeader
        title="Audit Trail"
        description="Every create, update, delete and status change across the system, logged automatically."
        filters={
          <Select value={moduleFilter} onValueChange={setModuleFilter}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Modules</SelectItem>
              {modules.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search audit log..."
        onExport={() =>
          exportToExcel(
            "audit-log",
            "Audit Log",
            rows.map((r) => ({ Timestamp: r.timestamp, User: r.userName, Module: r.module, Action: r.action, Record: r.recordNumber ?? "", Summary: r.summary })),
          )
        }
      />
    </div>
  )
}
