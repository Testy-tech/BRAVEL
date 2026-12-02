"use client";

import { useSyncExternalStore } from "react";

import { SIDEBAR_STORAGE_KEY as STORAGE_KEY } from "@/components/app/shell/sidebar-boot";

/**
 * Collapsed / expanded sidebar, stored on <html data-sidebar> so CSS can size the layout
 * before React hydrates (an inline script in the app layout restores it from localStorage).
 */
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return document.documentElement.dataset.sidebar === "collapsed";
}

function getServerSnapshot() {
  return false;
}

export function setSidebarCollapsed(collapsed: boolean) {
  document.documentElement.dataset.sidebar = collapsed ? "collapsed" : "expanded";
  try {
    localStorage.setItem(STORAGE_KEY, collapsed ? "collapsed" : "expanded");
  } catch {
    // Private mode: the choice just isn't remembered.
  }
  listeners.forEach((listener) => listener());
}

export function useSidebarCollapsed() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
