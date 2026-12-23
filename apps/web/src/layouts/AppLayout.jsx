import {
  Menu,
  X,
  BarChart3,
  CalendarDays,
  CircleHelp,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
} from "lucide-react";
import Brand from "../components/ui/Brand.jsx";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAppData } from "../contexts/AppDataContext.jsx";
import { useAuth } from "../contexts/useAuth.js";

const navigation = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/workout", label: "Workouts", icon: Dumbbell },
  { to: "/history", label: "History", icon: CalendarDays },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/planner", label: "AI planner", icon: Sparkles },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/help", label: "Help", icon: CircleHelp },
];

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { storageMessage, dismissStorageMessage } = useAppData();
  const { role, username, signOut } = useAuth();
  const [logoutError, setLogoutError] = useState("");

  async function handleSignOut() {
    setLogoutError("");
    try {
      await signOut();
    } catch (error) {
      setLogoutError(error.message);
    }
  }

  return (
    <div className="min-h-screen text-text">
      <header className="mast">
        <Link aria-label="FitForm home" to="/" onClick={() => setOpen(false)}>
          <Brand />
        </Link>
        <div className="dock">
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={18} /> : <Menu size={18} />} Menu
          </button>
          <nav id="navigation" aria-label="Main navigation" className={open ? "expanded" : ""}>
            {(role === "admin"
              ? [
                  { to: "/", label: "Management", icon: Settings, end: true },
                  ...navigation.filter((item) => ["/planner", "/help"].includes(item.to)),
                ]
              : navigation
            ).map(({ to, label, icon: Icon, end }) => (
              <NavLink aria-label={label} onClick={() => setOpen(false)} end={end} key={to} to={to}>
                <Icon aria-hidden="true" size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <button
            aria-label="Sign out"
            className="exit"
            title="Sign out"
            onClick={handleSignOut}
            type="button"
          >
            <LogOut aria-hidden="true" size={16} />
            <span className="hidden sm:inline">
              {role === "admin" ? "Admin" : username} / Sign out
            </span>
          </button>
        </div>
      </header>
      {logoutError && (
        <p
          className="mx-auto mt-4 max-w-7xl rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          role="alert"
        >
          Could not sign out: {logoutError}
        </p>
      )}
      {storageMessage && (
        <div
          className="mx-auto mt-4 flex max-w-7xl items-start justify-between gap-4 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning"
          role="alert"
        >
          <span>{storageMessage}</span>
          <button
            aria-label="Dismiss storage notice"
            className="rounded px-2 text-lg leading-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            onClick={dismissStorageMessage}
            type="button"
          >
            ×
          </button>
        </div>
      )}
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
        <Outlet />
      </main>
    </div>
  );
}
