import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { baseApi } from "./api/base-api";
import { initialUiState, uiSlice, type UiState } from "./slices/ui-slice";

const rootReducer = combineReducers({
  [baseApi.reducerPath]: baseApi.reducer,
  ui: uiSlice.reducer,
});

/**
 * Server data lives only in the RTK Query cache; `ui` holds the few truly
 * global UI values. Form state stays local to each form (useState).
 */
export function makeStore(ui: Partial<UiState> = {}) {
  const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
    preloadedState: { ui: { ...initialUiState, ...ui } },
  });
  // Enables refetchOnFocus / refetchOnReconnect.
  setupListeners(store.dispatch);
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = AppStore["dispatch"];
