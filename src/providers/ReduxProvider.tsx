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
        // Verify session via Next.js Route Handler session endpoint
        // The secure httpOnly accessToken cookie is automatically included in the request by the browser
        const res = await fetch("/api/auth/session");
        if (res.ok) {
          const data = await res.json();
          const user = data?.data?.user || data?.user;
          store.dispatch(
            setCredentials({
              user,
              accessToken: "", // Secure httpOnly cookie handles authorization, no client-side string needed
            })
          );
        } else {
          store.dispatch(setLoading(false));
        }
      } catch (err) {
        console.error("Error hydrating session in Redux Store:", err);
        store.dispatch(setLoading(false));
      }
    };

    hydrateSession();
  }, []);

  return <Provider store={store}>{children}</Provider>;
};

export default ReduxProvider;
