import type { IconType } from "react-icons";
import {
  LuLayoutDashboard,
  LuBuilding2,
  LuHardHat,
  LuCalendarDays,
  LuWallet,
  LuFileChartColumn,
  LuSettings,
  LuLogOut,
} from "react-icons/lu";

/**
 * A single entry in the sidebar navigation.
 */
export interface NavItem {
  /** Stable identifier used for active-state matching and callbacks */
  id: string;
  /** Label shown next to the icon */
  label: string;
  /** Destination href — swap for your router's Link if needed */
  href: string;
  /** Icon component rendered at 18px */
  icon: IconType;
  /** Renders the item with the destructive/footer treatment (Logout) */
  isDestructive?: boolean;
}

/** Main operations section of the sidebar */
export const PRIMARY_NAVIGATION: NavItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: LuLayoutDashboard },
  { id: "projects", label: "Projects", href: "/projects", icon: LuBuilding2 },
  { id: "workers", label: "Workers", href: "/workers", icon: LuHardHat },
  { id: "schedule", label: "Schedule", href: "/schedule", icon: LuCalendarDays },
  { id: "budget", label: "Budget", href: "/budget", icon: LuWallet },
  { id: "reports", label: "Reports", href: "/reports", icon: LuFileChartColumn },
];

/** Bottom-anchored section of the sidebar */
export const FOOTER_NAVIGATION: NavItem[] = [
  { id: "settings", label: "Settings", href: "/settings", icon: LuSettings },
  { id: "logout", label: "Logout", href: "/logout", icon: LuLogOut, isDestructive: true },
];