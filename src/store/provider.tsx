"use client";

import { useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { makeStore, type AppStore } from "./index";

const SIDEBAR_KEY = "wildhaven.sidebar-collapsed";

function readSidebarPreference() {
  try {
    return window.localStorage.getItem(SIDEBAR_KEY) === "true";
  } catch {
    return false;
  }
}

function persistSidebarPreference(store: AppStore) {
  let previous = store.getState().ui.sidebarCollapsed;
  store.subscribe(() => {
    const current = store.getState().ui.sidebarCollapsed;
    if (current === previous) return;
    previous = current;
    try {
      window.localStorage.setItem(SIDEBAR_KEY, String(current));
    } catch {
      // Preference simply not persisted.
    }
  });
}

// The provider only renders in the browser (see AppProviders), so one store per
// tab is safe and keeps the RTK Query cache across the login → dashboard navigation.
let browserStore: AppStore | undefined;

function getBrowserStore() {
  if (!browserStore) {
    browserStore = makeStore({ sidebarCollapsed: readSidebarPreference() });
    persistSidebarPreference(browserStore);
  }
  return browserStore;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(getBrowserStore);
  return <Provider store={store}>{children}</Provider>;
}
