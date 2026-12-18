import { addMonths, endOfMonth, format, getDay, isWeekend, startOfMonth, subMonths } from "date-fns"
import { CalendarCheck, CalendarDays, ChevronLeft, ChevronRight, Users as UsersIcon, UserX } from "lucide-react"
import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { KpiCard } from "@/components/KpiCard"
import { PageHeader } from "@/components/PageHeader"
import { sectionBorder, SectionTitle } from "@/components/SectionHeading"
import { exportToExcel } from "@/lib/exporters"
import { canMarkTeamAttendance } from "@/lib/permissions"
import { useAppStore } from "@/store"
import type { AttendanceStatus } from "@/types"
import { useShallow } from "zustand/react/shallow"

const STATUS_OPTIONS: AttendanceStatus[] = ["present", "absent", "half_day", "leave", "wfh"]
const STATUS_DOT: Record<AttendanceStatus, string> = {
  present: "bg-success",
  absent: "bg-danger",
  half_day: "bg-warning",
  leave: "bg-text-muted",
  wfh: "bg-info",
}

export function AttendancePage() {
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const users = useAppStore(useShallow((s) => s.users.filter((u) => u.active)))
  const attendance = useAppStore((s) => s.attendance)
  const markAttendance = useAppStore((s) => s.markAttendance)

  const canManageTeam = currentUser ? canMarkTeamAttendance(currentUser.role) || currentUser.role === "owner" : false
  const visibleUsers = canManageTeam ? users : users.filter((u) => u.id === currentUser?.id)

  const [month, setMonth] = useState(new Date())
  const [employeeId, setEmployeeId] = useState(currentUser?.id ?? "")

  const monthStart = startOfMonth(month)
  const monthEnd = endOfMonth(month)
  const days = Array.from({ length: monthEnd.getDate() }, (_, i) => new Date(monthStart.getFullYear(), monthStart.getMonth(), i + 1))
  const leadingBlanks = getDay(monthStart)

  const todayISO = format(new Date(), "yyyy-MM-dd")
  const myTodayRecord = attendance.find((a) => a.employeeId === currentUser?.id && a.date === todayISO)

  const employeeRecords = useMemo(() => {
    const map = new Map<string, (typeof attendance)[number]>()
    for (const a of attendance) if (a.employeeId === employeeId) map.set(a.date, a)
    return map
  }, [attendance, employeeId])

  const teamSummary = useMemo(() => {
    const monthKey = format(month, "yyyy-MM")
    return visibleUsers.map((u) => {
      const records = attendance.filter((a) => a.employeeId === u.id && a.date.startsWith(monthKey))
      const present = records.filter((r) => r.status === "present" || r.status === "wfh").length
      const workingDays = days.filter((d) => !isWeekend(d) && d <= new Date()).length || 1
      return {
        user: u,
        present: records.filter((r) => r.status === "present").length,
        absent: records.filter((r) => r.status === "absent").length,
        leave: records.filter((r) => r.status === "leave").length,
        halfDay: records.filter((r) => r.status === "half_day").length,
        wfh: records.filter((r) => r.status === "wfh").length,
        pct: Math.round((present / workingDays) * 100),
      }
    })
  }, [attendance, visibleUsers, month, days])

  const todaySummary = useMemo(() => {
    const todayRecords = visibleUsers.map((u) => attendance.find((a) => a.employeeId === u.id && a.date === todayISO))
    const present = todayRecords.filter((r) => r?.status === "present" || r?.status === "wfh").length
    const away = todayRecords.filter((r) => r?.status === "absent" || r?.status === "leave").length
    const avgPct = teamSummary.length ? Math.round(teamSummary.reduce((sum, r) => sum + r.pct, 0) / teamSummary.length) : 0
    return { present, away, avgPct }
  }, [attendance, visibleUsers, todayISO, teamSummary])

  return (
    <div>
      <PageHeader title="Attendance" description="Mark daily attendance and review monthly summaries." />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Present Today" value={todaySummary.present} icon={CalendarCheck} color="success" />
        <KpiCard label="Absent / Leave Today" value={todaySummary.away} icon={UserX} color="danger" />
        <KpiCard label="Avg Attendance" value={todaySummary.avgPct} format={(n) => `${n}%`} icon={UsersIcon} color="primary" />
      </div>

      {currentUser && (
        <Card className="mb-6" style={sectionBorder("primary")}>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div>
              <SectionTitle icon={CalendarCheck} color="primary">
                Today — {format(new Date(), "dd MMM yyyy")}
              </SectionTitle>
              <p className="mt-1 text-xs text-text-muted">{myTodayRecord ? "Marked" : "Not marked yet"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((status) => (
                <Button
                  key={status}
                  size="sm"
                  variant={myTodayRecord?.status === status ? "default" : "secondary"}
                  onClick={() => markAttendance(currentUser.id, todayISO, status, status === "present" || status === "half_day" || status === "wfh" ? "09:30" : undefined, status === "present" || status === "half_day" || status === "wfh" ? "18:30" : undefined)}
                >
                  {status.replace("_", " ")}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="mb-6" style={sectionBorder("info")}>
        <CardContent className="py-5">
          <SectionTitle icon={CalendarDays} color="info">
            Monthly Calendar
          </SectionTitle>
          <div className="mb-4 mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setMonth((m) => subMonths(m, 1))}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <p className="w-32 text-center text-sm font-semibold text-text">{format(month, "MMMM yyyy")}</p>
              <Button variant="ghost" size="icon" onClick={() => setMonth((m) => addMonths(m, 1))}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <Select value={employeeId} onValueChange={setEmployeeId}>
              <SelectTrigger className="w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {visibleUsers.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wide text-text-muted">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`b${i}`} />
            ))}
            {days.map((day) => {
              const iso = format(day, "yyyy-MM-dd")
              const record = employeeRecords.get(iso)
              const weekend = isWeekend(day)
              return (
                <div
                  key={iso}
                  className={`flex h-16 flex-col items-center justify-center gap-1 rounded-[var(--radius-control)] border text-xs ${
                    weekend ? "border-border/50 bg-surface-muted/50 text-text-muted" : "border-border"
                  }`}
                >
                  <span className="font-medium text-text">{day.getDate()}</span>
                  {record && <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[record.status]}`} />}
                  {canManageTeam && !weekend && employeeId && (
                    <Select value={record?.status ?? ""} onValueChange={(v) => markAttendance(employeeId, iso, v as AttendanceStatus)}>
                      <SelectTrigger className="h-5 w-full border-0 bg-transparent p-0 text-[10px] shadow-none">
                        <SelectValue placeholder="—" />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_OPTIONS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s.replace("_", " ")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {canManageTeam && (
        <Card style={sectionBorder("success")}>
          <CardHeader className="flex flex-row items-center justify-between border-b border-border px-5 py-3">
            <SectionTitle icon={UsersIcon} color="success">
              Team Summary — {format(month, "MMMM yyyy")}
            </SectionTitle>
            <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  exportToExcel(
                    "attendance-summary",
                    "Attendance",
                    teamSummary.map((r) => ({ Employee: r.user.name, Present: r.present, Absent: r.absent, Leave: r.leave, "Half Day": r.halfDay, WFH: r.wfh, "Attendance %": r.pct })),
                  )
                }
              >
                Export
              </Button>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="bg-success-soft/40 text-xs uppercase tracking-wide text-text-muted">
                <tr>
                  <th className="px-5 py-2.5 text-left">Employee</th>
                  <th className="px-5 py-2.5 text-right">Present</th>
                  <th className="px-5 py-2.5 text-right">Absent</th>
                  <th className="px-5 py-2.5 text-right">Leave</th>
                  <th className="px-5 py-2.5 text-right">Half Day</th>
                  <th className="px-5 py-2.5 text-right">WFH</th>
                  <th className="px-5 py-2.5 text-right">Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {teamSummary.map((r) => (
                  <tr key={r.user.id} className="border-t border-border">
                    <td className="px-5 py-2.5 font-medium">{r.user.name}</td>
                    <td className="px-5 py-2.5 text-right">{r.present}</td>
                    <td className="px-5 py-2.5 text-right">{r.absent}</td>
                    <td className="px-5 py-2.5 text-right">{r.leave}</td>
                    <td className="px-5 py-2.5 text-right">{r.halfDay}</td>
                    <td className="px-5 py-2.5 text-right">{r.wfh}</td>
                    <td className={`px-5 py-2.5 text-right font-semibold ${r.pct >= 90 ? "text-success" : r.pct >= 75 ? "text-warning" : "text-danger"}`}>{r.pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
