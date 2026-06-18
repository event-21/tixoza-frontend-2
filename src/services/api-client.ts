  import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";

// Custom type extension for pending request queues
interface FailedQueueItem {
  resolve: (value: string | PromiseLike<string>) => void;
  reject: (reason?: any) => void;
}

// Request cancellation registry
const pendingRequests = new Map<string, any>();

export const getRequestKey = (config: InternalAxiosRequestConfig) => {
  return [config.method, config.url, JSON.stringify(config.params), JSON.stringify(config.data)].join("&");
};

export const addPendingRequest = (config: InternalAxiosRequestConfig) => {
  const requestKey = getRequestKey(config);
  const source = axios.CancelToken.source();
  config.cancelToken = config.cancelToken || source.token;
  if (!pendingRequests.has(requestKey)) {
    pendingRequests.set(requestKey, source);
  }
};

export const removePendingRequest = (config: InternalAxiosRequestConfig) => {
  const requestKey = getRequestKey(config);
  if (pendingRequests.has(requestKey)) {
    pendingRequests.delete(requestKey);
  }
};

export const cancelAllPendingRequests = () => {
  pendingRequests.forEach((source) => {
    source.cancel("Operation cancelled due to route transition or manual reset.");
  });
  pendingRequests.clear();
};

let isRefreshing = false;
let failedQueue: FailedQueueItem[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

export const apiClient: AxiosInstance = axios.create({
  baseURL: "/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor: Inject Token & Deduplicate
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Append token from localStorage / cookies if running on client
    if (typeof window !== "undefined") {
      const token = document.cookie
        .split("; ")
        .find((row) => row.startsWith("accessToken="))
        ?.split("=")[1];
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    addPendingRequest(config);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle Token Refresh Queue & Global Errors
apiClient.interceptors.response.use(
  (response) => {
    removePendingRequest(response.config as InternalAxiosRequestConfig);
    const resBody = response.data;
    if (resBody && typeof resBody === "object" && resBody.success === true) {
      const mapped: any = {};
      if (resBody.data && typeof resBody.data === "object" && !Array.isArray(resBody.data)) {
        Object.assign(mapped, resBody.data);
      }
      mapped.data = resBody.data;
      if (resBody.meta) {
        Object.assign(mapped, resBody.meta);
      }
      Object.assign(mapped, resBody);
      return mapped;
    }
    return resBody;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (!originalRequest) {
      return Promise.reject(error);
    }

    removePendingRequest(originalRequest);

    // If unauthorized and not retried yet, trigger token refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshRes = await axios.post("/api/auth/refresh");
        const refreshData = refreshRes.data;
        const accessToken = refreshData?.data?.accessToken || refreshData?.accessToken;

        // Set access token cookie
        if (typeof window !== "undefined") {
          document.cookie = `accessToken=${accessToken}; path=/; max-age=900; SameSite=Lax`;
        }

        processQueue(null, accessToken);
        isRefreshing = false;

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        isRefreshing = false;
        // Global logout redirect on token refresh failure
        if (typeof window !== "undefined") {
          document.cookie = "accessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
          if (window.location.pathname !== "/") {
            window.location.href = "/";
          }
        }
        return Promise.reject(refreshError);
      }
    }

    // Standardize enterprise API error payloads
    const resData = error.response?.data as any;
    const errorPayload = {
      message: resData?.message || error.message || "An unexpected system error occurred.",
      status: error.response?.status,
      developerError: resData?.developerError || null,
    };

    return Promise.reject(errorPayload);
  }
);

export default apiClient;
