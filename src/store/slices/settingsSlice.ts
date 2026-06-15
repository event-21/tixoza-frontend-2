import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface SettingsState {
  siteName: string;
  logo: string;
  favicon: string;
  seoTitle: string;
  seoDescription: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  isConfigured: boolean;
}

const initialState: SettingsState = {
  siteName: "Enterprise Health Platform",
  logo: "/assets/logo.svg",
  favicon: "/favicon.ico",
  seoTitle: "World-Class Patient & Kidney Care Portal",
  seoDescription: "An advanced, enterprise-grade healthcare platform for patient administration.",
  contactEmail: "support@enterprise.com",
  contactPhone: "+1 (555) 019-9000",
  whatsappNumber: "+15550199000",
  smtpHost: "smtp.mailtrap.io",
  smtpPort: 2525,
  smtpUser: "enterprise-smtp",
  isConfigured: true,
};

const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {
    updateSettings: (state, action: PayloadAction<Partial<SettingsState>>) => {
      return { ...state, ...action.payload };
    },
    resetSettings: () => {
      return initialState;
    },
  },
});

export const { updateSettings, resetSettings } = settingsSlice.actions;
export default settingsSlice.reducer;
