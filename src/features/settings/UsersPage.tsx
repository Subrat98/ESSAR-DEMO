import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeaderTinted } from "@/components/ui/sheet"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { PageHeader } from "@/components/PageHeader"
import { initials } from "@/lib/formatters"
import { ROLE_LABELS } from "@/lib/permissions"
import { useAppStore } from "@/store"
import type { Role, User } from "@/types"
import { Plus, Users as UsersIcon } from "lucide-react"

const ROLES: Role[] = ["owner", "sales_manager", "sales_employee", "accounts_employee", "purchase_employee"]

export function UsersPage() {
  const users = useAppStore((s) => s.users)
  const addUser = useAppStore((s) => s.addUser)
  const updateUser = useAppStore((s) => s.updateUser)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<User | undefined>()

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [username, setUsername] = useState("")
  const [role, setRole] = useState<Role>("sales_employee")

  useEffect(() => {
    if (!formOpen) return
    setName(editing?.name ?? "")
    setEmail(editing?.email ?? "")
    setUsername(editing?.username ?? "")
    setRole(editing?.role ?? "sales_employee")
  }, [formOpen, editing])

  function handleSubmit() {
    if (!name.trim() || !username.trim() || !email.trim()) {
      toast.error("Name, username and email are required")
      return
    }
    if (editing) {
      updateUser(editing.id, { name, email, username, role })
      toast.success("User updated")
    } else {
      addUser({ name, email, username, password: "essar@123", role, avatarColor: ["#0B3D91", "#0EA5A4", "#8B5CF6", "#D97706"][users.length % 4], active: true })
      toast.success("User created", { description: "Default password: essar@123" })
    }
    setFormOpen(false)
  }

  return (
    <div>
      <PageHeader
        title="Users & Roles"
        description="Add teammates and assign their role — module access follows automatically."
        actions={
          <Button
            onClick={() => {
              setEditing(undefined)
              setFormOpen(true)
            }}
          >
            <Plus className="h-4 w-4" /> New User
          </Button>
        }
      />

      <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-xs uppercase tracking-wide text-text-muted">
            <tr>
              <th className="px-5 py-2.5 text-left">User</th>
              <th className="px-5 py-2.5 text-left">Username</th>
              <th className="px-5 py-2.5 text-left">Role</th>
              <th className="px-5 py-2.5 text-left">Status</th>
              <th className="px-5 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-border">
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback style={{ backgroundColor: u.avatarColor }}>{initials(u.name)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-text">{u.name}</p>
                      <p className="text-xs text-text-muted">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-2.5 text-text-muted">{u.username}</td>
                <td className="px-5 py-2.5">
                  <Badge variant="neutral">{ROLE_LABELS[u.role]}</Badge>
                </td>
                <td className="px-5 py-2.5">
                  <Badge variant={u.active ? "success" : "danger"}>{u.active ? "Active" : "Inactive"}</Badge>
                </td>
                <td className="px-5 py-2.5 text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditing(u)
                      setFormOpen(true)
                    }}
                  >
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => updateUser(u.id, { active: !u.active })}>
                    {u.active ? "Deactivate" : "Activate"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Sheet open={formOpen} onOpenChange={setFormOpen}>
        <SheetContent size="full">
          <SheetHeaderTinted icon={UsersIcon} title={editing ? "Edit User" : "New User"} />
          <SheetBody className="mx-auto flex w-full max-w-2xl flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label required>Full Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Username</Label>
              <Input value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as Role)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {!editing && <p className="text-xs text-text-muted">New users are created with the default demo password "essar@123".</p>}
          </SheetBody>
          <SheetFooter>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>{editing ? "Save Changes" : "Create User"}</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
