import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/** Layout state shared by the header and the sidebar. */
export type UiState = {
  /** Desktop sidebar reduced to icons (persisted in localStorage). */
  sidebarCollapsed: boolean;
  /** Mobile navigation panel. */
  mobileNavOpen: boolean;
};

export const initialUiState: UiState = { sidebarCollapsed: false, mobileNavOpen: false };

export const uiSlice = createSlice({
  name: "ui",
  initialState: initialUiState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setMobileNavOpen(state, action: PayloadAction<boolean>) {
      state.mobileNavOpen = action.payload;
    },
  },
});

export const { toggleSidebar, setMobileNavOpen } = uiSlice.actions;
