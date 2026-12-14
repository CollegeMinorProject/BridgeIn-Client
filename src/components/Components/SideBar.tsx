import { Link, NavLink } from "react-router-dom";
import {
  Bell,
  ClipboardList,
  Folder,
  UserCheck,
  Home,
  LogOut,
  MessageCircle,
  Waypoints,
  Brain,
  History,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import ThemeToggle from "@/components/Components/ThemeToggle";
import { useAuth } from "@/hooks/useAuthhook";
import { cn } from "@/lib/utils";
import { getInitials } from "@/pages/Profile/utils";
import { useAuthTokenStore } from "@/store/AuthStore";
import { useNotificationStore } from "@/store/NotificationStore";

type NavItem = {
  to: string;
  label: string;
  mobileLabel?: string;
  icon: ReactNode;
  badge?: number;
};

const itemClass =
  "relative flex min-h-12 min-w-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-transparent px-0.5 py-1.5 text-muted-foreground outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring motion-safe:transition-colors lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3";

function navIcon(Icon: LucideIcon) {
  return <Icon aria-hidden="true" className="size-5 lg:size-[18px]" strokeWidth={1.75} />;
}

function NavItemContent({
  icon,
  label,
  mobileLabel = label,
  badge = 0,
}: Omit<NavItem, "to">) {
  return (
    <>
      <span className="relative shrink-0">
        {icon}
        {badge > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 left-3.5 rounded-full bg-primary px-1 text-[9px] leading-3 font-bold tabular-nums text-primary-foreground ring-2 ring-sidebar lg:hidden"
          >
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </span>
      <span className="text-[10px] leading-none font-medium lg:hidden">
        {mobileLabel}
      </span>
      <span className="hidden text-sm font-medium lg:inline">{label}</span>
      {badge > 0 && (
        <span
          aria-hidden="true"
          className="ml-auto hidden rounded-full bg-sidebar-accent px-1.5 py-0.5 text-[11px] leading-4 font-semibold tabular-nums text-sidebar-accent-foreground lg:inline-flex"
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </>
  );
}

export default function Sidebar() {
  const { logout } = useAuth();
  const notifications = useNotificationStore((state) => state.Notification);
  const jobNotifications = useNotificationStore((state) => state.JobNotification);
  const unreadMessages = useNotificationStore((state) => state.ChatNotification);

  const user = useAuthTokenStore(state => state.user);
  const role = user?.role;
  const applicationNav: NavItem = role === "admin"
    ? { to: "/recruiter-requests", label: "Recruiter Requests", mobileLabel: "Requests", icon: navIcon(UserCheck) }
    : role === "recruiter" || role === "employer"
      ? { to: "/job-applications", label: "Job Applications", mobileLabel: "Applicants", icon: navIcon(ClipboardList) }
      : { to: "/my-applications", label: "My Applications", mobileLabel: "Applied", icon: navIcon(Folder) };

  const navItems: NavItem[] = [
    { to: "/", label: "Home", icon: navIcon(Home) },
    ...(role === "candidate"
      ? [
          { to: "/ai-demo-interview", label: "AI Demo Interview", mobileLabel: "Interview", icon: navIcon(Brain) },
          { to: "/interview-history", label: "Interview History", mobileLabel: "History", icon: navIcon(History) },
        ]
      : []),
    { ...applicationNav, badge: role === "admin" ? undefined : jobNotifications },
    {
      to: "/Chats",
      label: "Messages",
      mobileLabel: "Chats",
      icon: navIcon(MessageCircle),
      badge: unreadMessages,
    },
    {
      to: "/notification",
      label: "Notifications",
      mobileLabel: "Alerts",
      icon: navIcon(Bell),
      badge: notifications,
    },
    {
      to: "/profile",
      label: "Profile",
      icon: (
        <Avatar aria-hidden="true" className="size-5 after:border-sidebar-border">
          {user?.avatar && <AvatarImage src={user.avatar} alt="" />}
          <AvatarFallback className="bg-sidebar-accent text-[9px] font-semibold text-sidebar-accent-foreground">
            {getInitials(user?.name ?? "") || "?"}
          </AvatarFallback>
        </Avatar>
      ),
    },
  ];

  return (
    <nav
      aria-label="Main navigation"
      className={`fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-50 mx-auto grid max-w-md ${role === "candidate" ? "grid-cols-9" : "grid-cols-7"} gap-0.5 rounded-xl border border-sidebar-border bg-sidebar/95 p-1.5 font-sans shadow-2xl backdrop-blur-xl lg:sticky lg:inset-x-auto lg:top-0 lg:bottom-auto lg:mx-0 lg:h-dvh lg:max-w-none lg:grid-cols-1 lg:grid-rows-[minmax(4rem,1fr)_auto_minmax(6rem,1fr)] lg:gap-4 lg:self-start lg:overflow-y-auto lg:rounded-none lg:border-y-0 lg:border-l-0 lg:bg-sidebar lg:p-3`}
    >
      <Link
        to="/"
        className="hidden items-center gap-3 rounded-lg px-2 py-2 text-lg leading-none font-semibold tracking-tight text-sidebar-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring lg:flex lg:self-start"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-sidebar-border bg-sidebar-accent text-primary">
          <Waypoints aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </span>
        BridgeIn
      </Link>

      <ul className="contents lg:flex lg:flex-col lg:gap-1">
        {navItems.map(({ to, badge, ...item }) => (
          <li key={to} className="min-w-0">
            <NavLink
              to={to}
              end={to === "/" || to === "/profile"}
              aria-label={badge && badge > 0 ? `${item.label}, ${badge} unread` : item.label}
              className={({ isActive }) =>
                cn(
                  itemClass,
                  isActive &&
                    "border-sidebar-border bg-sidebar-accent text-sidebar-accent-foreground",
                )
              }
            >
              <NavItemContent {...item} badge={badge} />
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="col-span-2 grid min-w-0 grid-cols-2 gap-0.5 lg:col-span-1 lg:grid-cols-1 lg:gap-1 lg:self-end lg:border-t lg:border-sidebar-border lg:pt-3">
        <ThemeToggle sidebar />
        <button
          type="button"
          onClick={logout}
          className={cn(itemClass, "w-full cursor-pointer hover:text-destructive")}
        >
          <NavItemContent icon={navIcon(LogOut)} label="Log out" />
        </button>
      </div>
    </nav>
  );
}
