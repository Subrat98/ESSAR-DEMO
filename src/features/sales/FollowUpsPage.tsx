import { ChevronLeft, ChevronRight, Clock, Mail, Phone, Users as UsersIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { EmptyState } from "@/components/EmptyState"
import { KpiCard } from "@/components/KpiCard"
import { PageHeader } from "@/components/PageHeader"
import { sectionBorder, SectionTitle } from "@/components/SectionHeading"
import { formatDate, relativeTime } from "@/lib/formatters"
import { isOwnScopeRole } from "@/lib/permissions"
import { useAppStore } from "@/store"

const PAGE_SIZE = 10

const TYPE_ICON = { call: Phone, visit: UsersIcon, email: Mail }

export function FollowUpsPage() {
  const navigate = useNavigate()
  const followUps = useAppStore((s) => s.followUps)
  const customers = useAppStore((s) => s.customers)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const [page, setPage] = useState(0)

  const scoped = useMemo(() => {
    if (currentUser && isOwnScopeRole(currentUser.role)) return followUps.filter((f) => f.employeeId === currentUser.id)
    return followUps
  }, [followUps, currentUser])

  const today = new Date().toISOString().slice(0, 10)
  const in7Days = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  const dueSoon = scoped.filter((f) => f.nextFollowUpDate && f.nextFollowUpDate >= today && f.nextFollowUpDate <= in7Days).sort((a, b) => a.nextFollowUpDate!.localeCompare(b.nextFollowUpDate!))
  const overdue = scoped.filter((f) => f.nextFollowUpDate && f.nextFollowUpDate < today).length
  const thisMonthStart = today.slice(0, 7)
  const loggedThisMonth = scoped.filter((f) => f.date.startsWith(thisMonthStart)).length

  const recentAll = useMemo(() => [...scoped].sort((a, b) => b.date.localeCompare(a.date)), [scoped])
  const pageCount = Math.max(1, Math.ceil(recentAll.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const recent = recentAll.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  return (
    <div>
      <PageHeader title="Customer Follow-ups" description="Call, visit and email activity log across all customers." />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Due This Week" value={dueSoon.length} icon={Clock} color="warning" />
        <KpiCard label="Overdue" value={overdue} icon={Clock} color="danger" />
        <KpiCard label="Logged This Month" value={loggedThisMonth} icon={UsersIcon} color="success" />
      </div>

      <Card className="mb-6" style={sectionBorder("warning")}>
        <CardHeader>
          <SectionTitle icon={Clock} color="warning">Due This Week</SectionTitle>
        </CardHeader>
        <CardContent>
          {dueSoon.length === 0 ? (
            <p className="py-4 text-center text-sm text-text-muted">No follow-ups due in the next 7 days.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {dueSoon.map((f) => {
                const customer = customers.find((c) => c.id === f.customerId)
                return (
                  <button
                    key={f.id}
                    onClick={() => customer && navigate(`/customers/${customer.id}`)}
                    className="flex items-center justify-between rounded-[8px] border border-border px-3 py-2 text-left hover:bg-surface-muted"
                  >
                    <span className="text-sm font-medium text-text">{customer?.name}</span>
                    <Badge variant={f.nextFollowUpDate === today ? "danger" : "warning"}>{formatDate(f.nextFollowUpDate!)}</Badge>
                  </button>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card style={sectionBorder("accent")}>
        <CardHeader className="flex-row items-center justify-between">
          <SectionTitle icon={UsersIcon} color="accent">Recent Activity</SectionTitle>
          {recentAll.length > 0 && (
            <span className="text-xs text-text-muted">
              {currentPage * PAGE_SIZE + 1}–{Math.min((currentPage + 1) * PAGE_SIZE, recentAll.length)} of {recentAll.length}
            </span>
          )}
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <EmptyState title="No follow-ups logged yet" description="Open a customer record to log your first follow-up." />
          ) : (
            <>
              <div className="flex flex-col divide-y divide-border">
                {recent.map((f) => {
                  const customer = customers.find((c) => c.id === f.customerId)
                  const Icon = TYPE_ICON[f.type]
                  return (
                    <button
                      key={f.id}
                      onClick={() => customer && navigate(`/customers/${customer.id}`)}
                      className="flex items-start gap-3 py-3 text-left hover:bg-surface-muted"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-text">{customer?.name}</p>
                          <span className="text-xs text-text-muted">{relativeTime(f.date)}</span>
                        </div>
                        <p className="truncate text-sm text-text-muted">{f.notes}</p>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-sm text-text-muted">
                <span>
                  Page {currentPage + 1} of {pageCount}
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

    </div>
  )
}
