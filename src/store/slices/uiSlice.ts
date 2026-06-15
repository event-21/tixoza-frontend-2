import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  read: boolean;
  timestamp: string;
}

interface UiState {
  sidebarOpen: boolean;
  sidebarCollapsed: boolean;
  activeMenuKey: string;
  notifications: SystemNotification[];
}

const initialState: UiState = {
  sidebarOpen: false,
  sidebarCollapsed: false,
  activeMenuKey: "dashboard",
  notifications: [],
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    toggleSidebarCollapsed: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.sidebarCollapsed = action.payload;
    },
    setActiveMenuKey: (state, action: PayloadAction<string>) => {
      state.activeMenuKey = action.payload;
    },
    setNotifications: (state, action: PayloadAction<SystemNotification[]>) => {
      state.notifications = action.payload;
    },
    addNotification: (state, action: PayloadAction<Omit<SystemNotification, "id" | "read" | "timestamp">>) => {
      const newNotif: SystemNotification = {
        id: `notif-${Math.random().toString(36).substring(2, 9)}`,
        read: false,
        timestamp: new Date().toISOString(),
        ...action.payload,
      };
      state.notifications.unshift(newNotif);
    },
    markNotificationAsRead: (state, action: PayloadAction<string>) => {
      const notif = state.notifications.find((n) => n.id === action.payload);
      if (notif) notif.read = true;
    },
    markAllAsRead: (state) => {
      state.notifications.forEach((n) => {
        n.read = true;
      });
    },
    clearNotification: (state, action: PayloadAction<string>) => {
      state.notifications = state.notifications.filter((n) => n.id !== action.payload);
    },
  },
});

export const {
  toggleSidebar,
  setSidebarOpen,
  toggleSidebarCollapsed,
  setSidebarCollapsed,
  setActiveMenuKey,
  setNotifications,
  addNotification,
  markNotificationAsRead,
  markAllAsRead,
  clearNotification,
} = uiSlice.actions;

export default uiSlice.reducer;
