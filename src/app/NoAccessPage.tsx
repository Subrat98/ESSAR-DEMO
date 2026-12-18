import { ShieldAlert } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"

export function NoAccessPage() {
  const navigate = useNavigate()
  return (
    <div className="flex h-[70vh] flex-col items-center justify-center gap-3 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-semibold text-text">You don't have access to this page</h1>
      <p className="max-w-sm text-sm text-text-muted">
        Your current role doesn't include this module. Switch to a role with access from the top bar, or head back to your dashboard.
      </p>
      <Button onClick={() => navigate("/dashboard")}>Back to Dashboard</Button>
    </div>
  )
}
