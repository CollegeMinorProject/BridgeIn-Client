import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  Briefcase,
  Bell,
  User,
  LogOut,
  MessageCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNotificationStore } from "@/store/NotificationStore";
import { useAuth } from "@/hooks/useAuthhook";
import { navigateTo } from "@/lib/Navigation";
type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  fillWhenActive?: boolean;
};

function NavIcon({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <span className="relative">
      {active && (
        <span className="absolute -inset-2 -z-10 rounded-full bg-violet-500/30 blur-md" />
      )}
      <Icon
        className={cn(
          "size-5 shrink-0",
          active ? "text-violet-400" : "text-zinc-400",
        )}
        strokeWidth={active ? 2.5 : 1.75}
        fill={active && item.fillWhenActive ? "currentColor" : "none"}
      />
      {item.badge ? (
        <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500/90 px-1 text-[10px] font-bold text-white shadow-sm shadow-red-500/50">
          {item.badge}
        </span>
      ) : null}
    </span>
  );
}

function DockItem({
  item,
  active,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  onClick?: () => void;
}) {
  const content = (
    <span
      className={cn(
        "group relative flex size-11 items-center justify-center rounded-lg border border-transparent",
        "transition-all duration-300 hover:scale-105 hover:border-white/20 hover:bg-white/8",
        active && "border-white/10 bg-white/5 shadow-lg shadow-violet-500/10",
      )}
    >
      <NavIcon item={item} active={active} />

      {/* tooltip, desktop only */}
      <span
        className={cn(
          "pointer-events-none absolute left-full ml-3 hidden whitespace-nowrap rounded-lg border border-white/10",
          "bg-white/5 px-3 py-1.5 text-sm text-zinc-100 opacity-0 backdrop-blur-xl shadow-xl shadow-black/40",
          "transition-all duration-200 group-hover:opacity-100 lg:block",
        )}
      >
        {item.label}
      </span>
    </span>
  );

  return onClick ? (
    <button onClick={onClick} aria-label={item.label}>
      {content}
    </button>
  ) : (
    <Link to={item.to} aria-label={item.label}>
      {content}
    </Link>
  );
}

export default function Sidebar() {
  const { pathname } = useLocation();
  let { logout } = useAuth();
  const Notification = useNotificationStore((s) => s.Notification);
  const JobNotification = useNotificationStore((s) => s.JobNotification);
  const ChatNotification = useNotificationStore((s) => s.ChatNotification);

  const navItems: NavItem[] = [
    { to: "/", label: "Home", icon: Home, fillWhenActive: true },
    {
      to: "/Interview/abcd",
      label: "Job Posts",
      icon: Briefcase,
      badge: JobNotification || 0,
      fillWhenActive: true,
    },
    {
      to: "/chat",
      label: "Messages",
      icon: MessageCircle,
      badge: ChatNotification || 0,
      fillWhenActive: true,
    },
    {
      to: "/notification",
      label: "Notifications",
      icon: Bell,
      badge: Notification || 0,
      fillWhenActive: true,
    },
    { to: "/profile", label: "Profile", icon: User, fillWhenActive: true },
  ];

  const isActive = (to: string) =>
    to === "/" ? pathname === "/" : pathname.startsWith(to);

  const handleLogout = async (): Promise<void> => {
    await logout();
  };

  return (
    <nav
      className={cn(
        "fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1",
        "rounded-xl border border-white/10 bg-white/5 p-2 backdrop-blur-xl shadow-2xl shadow-black/40",
        "lg:left-4 lg:top-1/2 lg:bottom-auto lg:flex-col lg:-translate-y-1/2 lg:translate-x-0 lg:gap-2 lg:p-3",
      )}
    >
      {navItems.map((item) => (
        <DockItem key={item.to} item={item} active={isActive(item.to)} />
      ))}

      {/* spacer — no line, just breathing room before logout */}
      <div className="w-2 lg:h-2 lg:w-auto" />

      <DockItem
        item={{ to: "/login", label: "Logout", icon: LogOut }}
        active={false}
        onClick={handleLogout}
      />
    </nav>
  );
}
