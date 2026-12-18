import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  BarChart3,
  Boxes,
  Droplets,
  Eye,
  EyeOff,
  Gauge,
  Link2,
  Lock,
  LogIn,
  ShieldCheck,
  TrendingUp,
  User,
  UserCheck,
  Wallet,
} from "lucide-react"
import { type FormEvent, useState } from "react"
import { Navigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ROLE_LABELS } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import type { Role } from "@/types"
import { useAppStore } from "@/store"

const ROLE_META: Record<Role, { icon: typeof ShieldCheck; tint: string }> = {
  owner: { icon: ShieldCheck, tint: "bg-primary-soft text-primary" },
  sales_manager: { icon: TrendingUp, tint: "bg-accent/15 text-accent" },
  sales_employee: { icon: UserCheck, tint: "bg-info-soft text-info" },
  accounts_employee: { icon: Wallet, tint: "bg-success-soft text-success" },
  purchase_employee: { icon: Boxes, tint: "bg-warning-soft text-warning" },
}

const VALUE_POINTS = [
  { icon: Link2, text: "One Sales Order number links every PO, invoice, dispatch and payment" },
  { icon: BarChart3, text: "Live outstanding, ageing and GST reports — no spreadsheets" },
  { icon: ShieldCheck, text: "Role-based access for Sales, Accounts and Purchase teams" },
]

// Rising bubbles — a nod to fluid transmission: small droplets drifting upward through the panel.
const BUBBLES = [
  { left: "6%", size: 7, duration: 10, delay: 0 },
  { left: "16%", size: 4, duration: 13, delay: 2.2 },
  { left: "27%", size: 9, duration: 11.5, delay: 0.8 },
  { left: "41%", size: 5, duration: 14, delay: 3.6 },
  { left: "55%", size: 6, duration: 9.5, delay: 1.4 },
  { left: "68%", size: 10, duration: 15, delay: 4.4 },
  { left: "78%", size: 5, duration: 12, delay: 2.8 },
  { left: "88%", size: 7, duration: 10.5, delay: 0.4 },
  { left: "95%", size: 4, duration: 13.5, delay: 5.2 },
]

const containerStagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
}
const itemUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" as const } },
}

export function LoginPage() {
  const currentUserId = useAppStore((s) => s.currentUserId)
  const login = useAppStore((s) => s.login)
  const loginAsDemo = useAppStore((s) => s.loginAsDemo)
  const users = useAppStore((s) => s.users)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const reduceMotion = useReducedMotion()

  if (currentUserId) return <Navigate to="/dashboard" replace />

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    window.setTimeout(() => {
      if (!login(username, password)) {
        setError("Incorrect username or password. Try one of the demo logins below.")
      }
      setSubmitting(false)
    }, 250)
  }

  const demoRoles: Role[] = ["owner", "sales_manager", "sales_employee", "accounts_employee", "purchase_employee"]
  const floatTransition = (duration: number, delay = 0) =>
    reduceMotion
      ? { duration: 0 }
      : { duration, delay, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut" as const }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-bg lg:grid-cols-2">
      {/* ── Brand panel ───────────────────────────────────────────── */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B3D91] via-[#0C3680] to-[#081F4D] p-10 text-white lg:flex">
        {/* ambient glow orbs */}
        <motion.div
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#2DD4BF]/25 blur-3xl"
          animate={reduceMotion ? undefined : { x: [0, 30, 0], y: [0, 20, 0] }}
          transition={floatTransition(9)}
        />
        <motion.div
          className="pointer-events-none absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-[#FCA5A5]/20 blur-3xl"
          animate={reduceMotion ? undefined : { x: [0, -20, 0], y: [0, -30, 0] }}
          transition={floatTransition(11, 0.5)}
        />
        <motion.div
          className="pointer-events-none absolute right-1/3 top-1/2 h-64 w-64 rounded-full bg-white/10 blur-3xl"
          animate={reduceMotion ? undefined : { x: [0, 16, 0], y: [0, -18, 0] }}
          transition={floatTransition(13, 1.2)}
        />

        {/* flowing wave-line pattern — each line drifts independently, like fluid in motion */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.16]" viewBox="0 0 400 800" fill="none">
          {[100, 250, 400, 550, 700].map((y, i) => (
            <motion.path
              key={y}
              d={`M-20 ${y} Q 100 ${y + 50} 200 ${y} T 420 ${y}`}
              stroke="white"
              strokeWidth="2"
              animate={reduceMotion ? undefined : { x: [0, 14, 0], opacity: [0.6, 1, 0.6] }}
              transition={floatTransition(8 + i * 1.3, i * 0.6)}
            />
          ))}
          <motion.circle
            cx="340"
            cy="140"
            r="90"
            stroke="white"
            strokeWidth="1.5"
            animate={reduceMotion ? undefined : { scale: [1, 1.06, 1] }}
            transition={floatTransition(10)}
          />
          <motion.circle
            cx="60"
            cy="620"
            r="70"
            stroke="white"
            strokeWidth="1.5"
            animate={reduceMotion ? undefined : { scale: [1, 1.08, 1] }}
            transition={floatTransition(9, 1)}
          />
        </svg>

        {/* rising bubbles — fluid-transmission motif */}
        {!reduceMotion &&
          BUBBLES.map((b, i) => (
            <motion.div
              key={i}
              className="pointer-events-none absolute bottom-0 rounded-full bg-white/25"
              style={{ left: b.left, width: b.size, height: b.size }}
              animate={{ y: [0, -820], opacity: [0, 0.8, 0.8, 0] }}
              transition={{ duration: b.duration, delay: b.delay, repeat: Infinity, ease: "linear" }}
            />
          ))}

        {/* decorative floating product icons */}
        <motion.div
          className="pointer-events-none absolute right-16 top-28 text-white/15"
          animate={reduceMotion ? undefined : { y: [0, -14, 0] }}
          transition={floatTransition(6)}
        >
          <Gauge className="h-16 w-16" />
        </motion.div>
        <motion.div
          className="pointer-events-none absolute bottom-40 right-28 text-[#FCA5A5]/20"
          animate={reduceMotion ? undefined : { y: [0, 12, 0] }}
          transition={floatTransition(7, 1)}
        >
          <Droplets className="h-12 w-12" />
        </motion.div>
        <motion.div
          className="pointer-events-none absolute left-1/3 top-1/2 text-white/10"
          animate={reduceMotion ? undefined : { y: [0, -10, 0], rotate: [0, 6, 0] }}
          transition={floatTransition(8, 2)}
        >
          <Boxes className="h-10 w-10" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="relative flex items-center gap-2.5"
        >
          <motion.div
            initial={{ scale: 0.6, rotate: -12, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
            className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#2DD4BF]/60 to-white/10 shadow-[0_0_0_1px_rgba(255,255,255,0.2)]"
          >
            <Droplets className="h-5 w-5" />
          </motion.div>
          <div className="leading-tight">
            <span className="block text-lg font-bold tracking-wide">
              ESSAR <span className="bg-gradient-to-r from-[#FCA5A5] to-[#2DD4BF] bg-clip-text text-transparent">CORPORATION</span>
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-[0.18em] text-white/55">Industrial Engineering</span>
          </div>
        </motion.div>

        <motion.div variants={containerStagger} initial="hidden" animate="show" className="relative">
          <motion.p variants={itemUp} className="text-[34px] font-bold leading-[1.15] tracking-tight">
            Efficiency in{" "}
            <span className="bg-gradient-to-r from-[#FCA5A5] to-[#2DD4BF] bg-clip-text text-transparent">Fluid Transmission</span>
          </motion.p>
          <motion.p variants={itemUp} className="mt-3 max-w-md text-sm text-white/70">
            Mechanical Seals, Centrifugal Pumps &amp; Pump Spares — Sales, Orders, Accounts and Purchase in one simple system.
          </motion.p>
          <motion.ul variants={containerStagger} className="mt-9 flex flex-col gap-3.5">
            {VALUE_POINTS.map(({ icon: Icon, text }) => (
              <motion.li key={text} variants={itemUp} className="flex items-start gap-3 text-sm text-white/85">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#2DD4BF]/15 ring-1 ring-[#2DD4BF]/30">
                  <Icon className="h-3.5 w-3.5 text-[#2DD4BF]" />
                </span>
                <span className="pt-1">{text}</span>
              </motion.li>
            ))}
          </motion.ul>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.6 }}
          className="relative text-xs text-white/45"
        >
          © {new Date().getFullYear()} ESSAR Corporation — Internal CRM Proof of Concept
        </motion.p>
      </div>

      {/* ── Sign-in panel ─────────────────────────────────────────── */}
      <div className="relative flex flex-col items-center justify-center gap-8 overflow-hidden bg-gradient-to-b from-primary-soft/40 via-bg to-bg p-6 py-12 lg:p-10 dark:from-primary-soft/15">
        {/* glowing seam between the two panels */}
        <div className="pointer-events-none absolute -left-px top-0 hidden h-full w-px bg-gradient-to-b from-transparent via-primary/40 to-transparent lg:block" />

        {/* subtle dot-grid texture */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.5] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)] dark:opacity-[0.25]"
          style={{ backgroundImage: "radial-gradient(var(--border) 1px, transparent 1px)", backgroundSize: "22px 22px" }}
        />

        <motion.div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-primary-soft blur-3xl dark:bg-primary-soft/30"
          animate={reduceMotion ? undefined : { x: [0, -20, 0], y: [0, 18, 0] }}
          transition={floatTransition(10)}
        />
        <motion.div
          className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-accent/15 blur-3xl"
          animate={reduceMotion ? undefined : { x: [0, 18, 0], y: [0, -16, 0] }}
          transition={floatTransition(12, 0.8)}
        />
        <motion.div
          className="pointer-events-none absolute right-1/3 top-1/2 h-56 w-56 rounded-full bg-success/10 blur-3xl"
          animate={reduceMotion ? undefined : { x: [0, 14, 0], y: [0, 14, 0] }}
          transition={floatTransition(13, 1.4)}
        />

        {/* compact brand header for small screens */}
        <div className="flex items-center gap-2.5 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary text-white">
            <Droplets className="h-4.5 w-4.5" />
          </div>
          <span className="text-base font-semibold tracking-wide text-text">ESSAR CORPORATION</span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="relative w-full max-w-sm"
        >
          <div className="mb-5 flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white shadow-[0_4px_14px_-4px_rgba(220,38,38,0.45)] ring-1 ring-white/20">
              <Droplets className="h-3 w-3" />
              Essar Corporation
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-text">Welcome back</h1>
            <p className="mt-1 text-sm text-text-muted">Sign in to ESSAR CRM, or pick a demo role below.</p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-surface/90 p-6 shadow-[var(--shadow-popover)] backdrop-blur-sm"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="username">Username</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. rajesh"
                  autoComplete="username"
                  className="pl-9"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="essar@123"
                  autoComplete="current-password"
                  className="pl-9 pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted transition-colors hover:text-text"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-center gap-2 rounded-[var(--radius-control)] border border-danger/25 bg-danger-soft px-3 py-2 text-sm text-danger"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <Button type="submit" className="mt-1 h-10.5" disabled={submitting}>
              {submitting ? (
                <motion.span
                  className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.7, repeat: Infinity, ease: "linear" }}
                />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              Sign in
            </Button>
          </form>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1, ease: "easeOut" }}
          className="relative w-full max-w-sm"
        >
          <div className="mb-3 flex items-center gap-3 lg:justify-start">
            <span className="h-px flex-1 bg-border" />
            <p className="text-center text-xs font-semibold uppercase tracking-wide text-text-muted">Demo login as…</p>
            <span className="h-px flex-1 bg-border" />
          </div>
          <motion.div
            variants={containerStagger}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          >
            {demoRoles.map((role, i) => {
              const user = users.find((u) => u.role === role)
              if (!user) return null
              const { icon: Icon, tint } = ROLE_META[role]
              const isDanglingLast = i === demoRoles.length - 1 && demoRoles.length % 2 === 1
              return (
                <motion.button
                  key={role}
                  variants={itemUp}
                  whileHover={reduceMotion ? undefined : { y: -3, scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => loginAsDemo(user.id)}
                  className={cn(
                    "group flex items-center gap-3 rounded-[var(--radius-control)] border border-border bg-surface p-3 text-left transition-colors hover:border-primary/40 hover:shadow-[var(--shadow-soft-hover)]",
                    isDanglingLast && "sm:col-span-2 sm:mx-auto sm:w-[calc(50%-0.25rem)]",
                  )}
                >
                  <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] transition-transform group-hover:scale-110", tint)}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-text" title={user.name}>{user.name}</p>
                    <p className="truncate text-xs text-text-muted">{ROLE_LABELS[role]}</p>
                  </div>
                </motion.button>
              )
            })}
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}
