const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8080/api";

export const getToken = () => {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("jwtToken") ||
    ""
  );
};

export const setToken = (token) => {
  if (token) {
    localStorage.setItem("token", token);
    localStorage.setItem("jwtToken", token);
  }
};

export const clearAuth = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("jwtToken");
  localStorage.removeItem("driveSafeUser");
  localStorage.removeItem("isLoggedIn");
};

export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("driveSafeUser") || "{}");
  } catch {
    return {};
  }
};

export const setStoredUser = (user) => {
  if (user) {
    localStorage.setItem("driveSafeUser", JSON.stringify(user));
  }
};

export const isAuthenticated = () => {
  return Boolean(getToken());
};

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getToken();

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);

    let data = null;
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = text ? { message: text } : {};
      }
    }

    if (!response.ok) {
      const errorMessage =
        data?.error ||
        data?.message ||
        (typeof data === "object" ? Object.values(data)[0] : null) ||
        `Request failed with status ${response.status}`;

      const error = new Error(errorMessage);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    if (error.name === "TypeError" && error.message.includes("fetch")) {
      const connectionError = new Error(
        "Cannot connect to DriveSafe server. Please ensure the Spring Boot backend is running on http://localhost:8080"
      );
      connectionError.status = 0;
      throw connectionError;
    }
    throw error;
  }
}

export const api = {
  baseUrl: API_BASE_URL,
  auth: {
    login: async (credentials) => {
      const data = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      });

      if (data?.token) {
        setToken(data.token);
        setStoredUser({
          userId: data.userId,
          name: data.name,
          fullName: data.name,
          email: data.email,
          loginId: credentials.loginId,
          token: data.token,
        });
        localStorage.setItem("isLoggedIn", "true");
      }

      return data;
    },

    register: async (userData) => {
      return request("/auth/register", {
        method: "POST",
        body: JSON.stringify(userData),
      });
    },

    logout: () => {
      clearAuth();
    },
  },

  user: {
    getProfile: async () => {
      const profile = await request("/users/me", {
        method: "GET",
      });

      if (profile) {
        const existing = getStoredUser();
        setStoredUser({
          ...existing,
          ...profile,
        });
      }

      return profile;
    },
  },

  monitoring: {
    startSession: async () => {
      return request("/monitoring/start", {
        method: "POST",
      });
    },

    stopSession: async (sessionId) => {
      return request(`/monitoring/${sessionId}/stop`, {
        method: "POST",
      });
    },

    recordDrowsiness: async ({ sessionId, eyeClosedDuration = 2.0 }) => {
      return request("/monitoring/drowsiness", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          eyeClosedDuration,
        }),
      });
    },

    respondToAlert: async (eventId) => {
      return request(`/monitoring/events/${eventId}/respond`, {
        method: "POST",
      });
    },

    escalateCritical: async (eventId) => {
      return request(`/monitoring/events/${eventId}/escalate`, {
        method: "POST",
      });
    },

    sendEmergencyAlert: async ({ alertType = "SMS", message = "Critical drowsiness detected", eventId = null, sessionId = null } = {}) => {
      if (eventId) {
        return api.monitoring.escalateCritical(eventId);
      }

      return request("/monitoring/emergency", {
        method: "POST",
        body: JSON.stringify({
          alertType,
          message,
          eventId,
          sessionId,
        }),
      });
    },

    reportAccident: async ({ latitude = null, longitude = null, address = null, sessionId = null, severity = "HIGH", notes = "" } = {}) => {
      return request("/monitoring/accident", {
        method: "POST",
        body: JSON.stringify({
          latitude,
          longitude,
          address,
          sessionId,
          severity,
          notes,
        }),
      });
    },

    getSessions: async () => {
      return request("/monitoring/sessions", {
        method: "GET",
      });
    },

    getEmergencyAlerts: async () => {
      return request("/monitoring/emergency-alerts", {
        method: "GET",
      });
    },
  },
};

export default api;
