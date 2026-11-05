// Razorpay Standard Checkout. The script is the gateway's own hosted file and is allowed by the CSP in next.config.ts.
const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

export interface RazorpayFailure {
  error?: { code?: string; description?: string };
}

export interface RazorpayOptions {
  key: string;
  order_id: string;
  /** Paise */
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name?: string; email?: string; contact?: string; method?: string };
  theme: { color: string };
  handler: () => void;
  modal: { ondismiss: () => void };
}

export interface RazorpayCheckout {
  open: () => void;
  close: () => void;
  on: (event: "payment.failed", listener: (response: RazorpayFailure) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayCheckout;
  }
}

let loading: Promise<void> | null = null;

/** Adds the script once. A failed load is forgotten so a retry can try again. */
export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      loading = null;
      reject(new Error("The payment window couldn't be loaded. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return loading;
}
