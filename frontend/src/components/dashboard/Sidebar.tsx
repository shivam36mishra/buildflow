import { useRef } from "react";
import { LuX } from "react-icons/lu";
import type { MouseEvent } from "react";
import { Link } from "react-router-dom";
import { Brand } from "../common/Brand";

import {
  PRIMARY_NAVIGATION,
  FOOTER_NAVIGATION,
  type NavItem,
} from "../../types/navigation";

import { useClickOutside } from "../../hooks/useClickOutside";

export interface SidebarProps {
  /** ID of the currently active nav item */
  activeNavId?: string;

  /** Called with a NavItem's ID when it's clicked */
  onNavigate?: (id: string) => void;

  /** Whether the mobile drawer is open */
  isMobileOpen: boolean;

  /** Called to close the mobile drawer */
  onMobileClose: () => void;
}

export function Sidebar({
  activeNavId = "dashboard",
  onNavigate,
  isMobileOpen,
  onMobileClose,
}: SidebarProps) {
  const panelRef = useRef<HTMLElement>(null);

  useClickOutside(panelRef, onMobileClose, isMobileOpen);

  function handleClick(e: MouseEvent, item: NavItem) {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(item.id);
    }

    onMobileClose();
  }

  return (
    <>
      {/* Mobile backdrop */}
      <div
        aria-hidden="true"
        onClick={onMobileClose}
        className={`fixed inset-0 z-40 bg-bf-ink/60 backdrop-blur-[2px] transition-opacity duration-300 md:hidden ${
          isMobileOpen
            ? "opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Sidebar */}
      <aside
        ref={panelRef}
        aria-label="Primary navigation"
        className={`bf-sidebar fixed inset-y-0 left-0 z-50 flex h-dvh w-[238px] shrink-0 flex-col bg-bf-ink transition-transform duration-300 ease-swift md:sticky md:top-0 md:translate-x-0 ${
          isMobileOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="relative flex items-center justify-between px-5 py-7">
          <Brand to="/dashboard" onClick={onMobileClose} />

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onMobileClose}
            aria-label="Close menu"
            className="relative rounded-md p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white md:hidden"
          >
            <LuX size={18} />
          </button>
        </div>

        <div className="mx-5 h-px bg-white/10" />

        {/* Primary Navigation */}
        <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-white/45">
            Workspace
          </p>

          <ul className="space-y-1">
            {PRIMARY_NAVIGATION.map((item) => (
              <NavRow
                key={item.id}
                item={item}
                isActive={activeNavId === item.id}
                onClick={handleClick}
              />
            ))}
          </ul>
        </nav>

        {/* Footer Navigation */}
        <div className="border-t border-white/10 px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-white/45">Account</p>
          <ul className="space-y-1">
            {FOOTER_NAVIGATION.map((item) => (
              <NavRow
                key={item.id}
                item={item}
                isActive={activeNavId === item.id}
                onClick={handleClick}
              />
            ))}
          </ul>
        </div>
      </aside>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Navigation Row                                                             */
/* -------------------------------------------------------------------------- */

function NavRow({
  item,
  isActive,
  onClick,
}: {
  item: NavItem;
  isActive: boolean;
  onClick: (e: MouseEvent, item: NavItem) => void;
}) {
  const Icon = item.icon;

  /* Destructive navigation item */
  if (item.isDestructive) {
    return (
      <li>
        <Link
          to={item.href}
          onClick={(e) => onClick(e, item)}
          className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium text-white/60 transition-colors duration-150 hover:bg-bf-danger/15 hover:text-bf-danger"
        >
          <Icon size={18} className="shrink-0" />

          {item.label}
        </Link>
      </li>
    );
  }

  /* Normal navigation item */
  return (
    <li className="relative">
      {/* Active indicator */}
      <span
        className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-bf-amber transition-all duration-200 ease-swift ${
          isActive ? "opacity-100" : "opacity-0"
        }`}
      />

      <Link
        to={item.href}
        onClick={(e) => onClick(e, item)}
        aria-current={isActive ? "page" : undefined}
        className={`bf-nav-item group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-all duration-150 ease-swift ${
          isActive
            ? "bg-white/[0.10] text-white"
            : "text-white/60 hover:translate-x-0.5 hover:bg-white/[0.06] hover:text-white"
        }`}
      >
        <Icon
          size={18}
          className={`shrink-0 transition-colors duration-150 ${
            isActive
              ? "text-bf-amber"
              : "text-white/45 group-hover:text-bf-steel-light"
          }`}
        />

        {item.label}
      </Link>
    </li>
  );
}

