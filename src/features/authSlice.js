import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { clearSessionTokens } from "../api/axios";
import { setAccessToken } from "../api/tokenStore";

export const loginUser = createAsyncThunk(
  "auth/login",
  async (creds, { rejectWithValue }) => {
    try {
      const res = await api.post("/api/auth/login", {
        email: creds.email,
        password: creds.password,
      });
      return res.data;
    } catch (error) {
      console.error(
        "Login error details:",
        error.response?.data || error.message,
      );
      // Return the actual error message from backend
      if (error.response?.data?.error) {
        return rejectWithValue(error.response.data.error);
      }
      return rejectWithValue(error.message || "Login failed");
    }
  },
);

// Google sign-in (web/mobile web): ID token from Google Identity Services,
// verified server-side. Same session shape as password login.
export const googleLogin = createAsyncThunk(
  "auth/google",
  async (idToken, { rejectWithValue }) => {
    try {
      const res = await api.post("/api/auth/google", { idToken });
      return res.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || "Google sign-in failed. Please try again.",
      );
    }
  },
);

// Google sign-in (Android app): one-time code from the deep link.
export const googleExchangeLogin = createAsyncThunk(
  "auth/googleExchange",
  async (arg, { rejectWithValue }) => {
    // { code, codeVerifier } — the verifier proves this device started the
    // flow (its SHA-256 challenge was sent to /google/start). A bare string
    // is still accepted for older callers.
    const { code, codeVerifier } =
      typeof arg === "string" ? { code: arg } : arg || {};
    try {
      const res = await api.post("/api/auth/google/exchange", {
        code,
        ...(codeVerifier ? { code_verifier: codeVerifier } : {}),
      });
      return res.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || "Google sign-in failed. Please try again.",
      );
    }
  },
);

export const register = createAsyncThunk(
  "auth/register",
  async (details, { rejectWithValue }) => {
    try {
      const res = await api.post("/api/auth/register", details);
      return res.data;
    } catch (error) {
      console.error(
        "Registration error details:",
        error.response?.data || error.message,
      );
      // Return the full error response to handle validation errors
      if (error.response?.data) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue({ error: error.message || "Registration failed" });
    }
  },
);

// Fetch current authenticated user's profile using stored token
export const fetchCurrentUser = createAsyncThunk(
  "auth/fetchCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get("/api/auth/profile");
      return res.data;
    } catch (error) {
      // Guests get a 401 here on every page load — expected, not an error.
      // Logging it put a console error on every anonymous visit
      // (Lighthouse Best Practices).
      if (error.response?.status !== 401) {
        console.error(
          "Failed to fetch current user:",
          error.response?.data || error.message,
        );
      }
      return rejectWithValue(
        error.response?.data?.error || error.message || "Failed to fetch user",
      );
    }
  },
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    // Tokens are stored in httpOnly cookies — NOT in state or localStorage
    loading: false,
    error: null,
  },
  reducers: {
    logout: (state) => {
      state.user = null;
      state.error = null;
      // Memory access token + native refresh token cleared locally;
      // token cookies are cleared by the backend /api/auth/logout endpoint.
      clearSessionTokens();
    },
    autoLogout: (state, action) => {
      console.log(
        "Auto-logout triggered:",
        action.payload?.reason || "Inactivity",
      );
      state.user = null;
      state.error = null;
      clearSessionTokens();
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        const u = action.payload.user || {};
        // Backend returns { id } not { _id }; normalize so all consumers use _id.
        state.user = u._id ? u : { ...u, _id: u.id };
        state.loading = false;
        state.error = null;
        // In-memory only (iOS Safari ITP Bearer fallback) — never web storage.
        if (action.payload.accessToken) setAccessToken(action.payload.accessToken);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        // Use the payload from rejectWithValue, fallback to error.message
        state.error = action.payload || action.error?.message || "Login failed";
      })
      .addCase(googleLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(googleExchangeLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(googleLogin.fulfilled, (state, action) => {
        const u = action.payload.user || {};
        state.user = u._id ? u : { ...u, _id: u.id };
        state.loading = false;
        state.error = null;
        if (action.payload.accessToken) setAccessToken(action.payload.accessToken);
      })
      .addCase(googleExchangeLogin.fulfilled, (state, action) => {
        const u = action.payload.user || {};
        state.user = u._id ? u : { ...u, _id: u.id };
        state.loading = false;
        state.error = null;
        if (action.payload.accessToken) setAccessToken(action.payload.accessToken);
      })
      .addCase(googleLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Google sign-in failed. Please try again.";
      })
      .addCase(googleExchangeLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Google sign-in failed. Please try again.";
      })
      .addCase(register.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        const u = action.payload.user || {};
        state.user = u._id ? u : { ...u, _id: u.id };
        state.loading = false;
        state.error = null;
        if (action.payload.accessToken) setAccessToken(action.payload.accessToken);
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        // Use the payload from rejectWithValue, fallback to error.message
        state.error =
          action.payload || action.error?.message || "Registration failed";
      })
      // Handle fetchCurrentUser
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.loading = false;
        state.error = null;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.loading = false;
        // Do NOT clear state.user here — if the user just logged in and this fires
        // due to a cookie timing/mobile ITP issue, wiping user causes instant logout.
        // The axios interceptor + refresh-token flow handles true auth failures.
        // Only clear on initial hydration (user was already null).
        if (!state.user) {
          state.user = null; // already null — no-op, just for clarity
        }
      });
  },
});

export const { logout, autoLogout, clearError } = authSlice.actions;
export default authSlice.reducer;
