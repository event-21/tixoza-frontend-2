"use client";

import React, { useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "../store/store";
import { setCredentials, setLoading } from "../store/slices/authSlice";

interface ReduxProviderProps {
  children: React.ReactNode;
}

export const ReduxProvider: React.FC<ReduxProviderProps> = ({ children }) => {
  useEffect(() => {
    const hydrateSession = async () => {
      try {
        // Read accessToken from cookie to check if session exists
        const match = document.cookie.split("; ").find((row) => row.startsWith("accessToken="));
        const token = match ? match.split("=")[1] : null;

        if (token) {
          // Verify session via Next.js Route Handler session endpoint
          const res = await fetch("/api/auth/session");
          if (res.ok) {
            const data = await res.json();
            store.dispatch(
              setCredentials({
                user: data.user,
                accessToken: token,
              })
            );
          } else {
            // Cookie exists but token is invalid or expired
            document.cookie = "accessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
            store.dispatch(setLoading(false));
          }
        } else {
          store.dispatch(setLoading(false));
        }
      } catch (err) {
        console.error("Error hydratating session in Redux Store:", err);
        store.dispatch(setLoading(false));
      }
    };

    hydrateSession();
  }, []);

  return <Provider store={store}>{children}</Provider>;
};

export default ReduxProvider;
