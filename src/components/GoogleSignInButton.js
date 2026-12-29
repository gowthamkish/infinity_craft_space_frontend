import { useEffect, useRef, useState } from "react";
import { Box, Button, CircularProgress, Typography } from "@mui/material";
import { API_BASE_URL } from "../api/axios";
import {
  GOOGLE_CLIENT_ID,
  isGoogleConfigured,
  loadGoogleIdentityServices,
  beginGooglePkce,
} from "../utils/googleAuth";

const IS_NATIVE_APP = (() => {
  try {
    return !!window.Capacitor?.isNativePlatform?.();
  } catch {
    return false;
  }
})();

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

/**
 * "Continue with Google".
 * - Web/mobile web: official GIS button; onCredential(idToken) on success.
 * - Android app: opens the backend OAuth start in the system browser;
 *   the deep link back is handled by native.js -> /auth/google/callback.
 * - Not configured (no VITE_GOOGLE_CLIENT_ID on web): renders nothing on
 *   web so customers never see a dead button. In the app the button only
 *   needs the backend configured, so it always shows there; if the backend
 *   is not configured its start page explains and email login still works.
 */
export default function GoogleSignInButton({ onCredential, onError, disabled }) {
  const hostRef = useRef(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (IS_NATIVE_APP || !isGoogleConfigured() || !hostRef.current) return;
    let cancelled = false;
    loadGoogleIdentityServices()
      .then((google) => {
        if (cancelled || !hostRef.current) return;
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response?.credential) callbackRef.current?.(response.credential);
            else onError?.("Google sign-in was cancelled.");
          },
        });
        hostRef.current.innerHTML = "";
        google.accounts.id.renderButton(hostRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rect",
          logo_alignment: "left",
          width: Math.min(hostRef.current.offsetWidth || 360, 400),
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (IS_NATIVE_APP) {
    const openGoogle = async () => {
      setBusy(true);
      try {
        const { Browser } = await import("@capacitor/browser");
        // Device-bound flow: send only the SHA-256 challenge now; the
        // verifier stays on this device and is presented at exchange.
        const challenge = await beginGooglePkce();
        const startUrl = challenge
          ? `${API_BASE_URL}/api/auth/google/start?code_challenge=${encodeURIComponent(challenge)}&code_challenge_method=S256`
          : `${API_BASE_URL}/api/auth/google/start`;
        await Browser.open({
          url: startUrl,
          presentationStyle: "popover",
        });
      } catch {
        onError?.("Could not open Google sign-in. Please use email and password.");
      } finally {
        setBusy(false);
      }
    };
    return (
      <Button
        type="button"
        variant="outlined"
        fullWidth
        disabled={disabled || busy}
        onClick={openGoogle}
        startIcon={busy ? <CircularProgress size={18} /> : <GoogleG />}
        sx={{
          height: 52,
          fontWeight: 600,
          fontSize: "0.9375rem",
          borderRadius: "12px",
          color: "#3b2416",
          borderColor: "#d8c3ae",
          bgcolor: "#fffdf8",
          textTransform: "none",
          "&:hover": { borderColor: "#7b1e2b", bgcolor: "#f7e6e4" },
        }}
      >
        Continue with Google
      </Button>
    );
  }

  if (!isGoogleConfigured() || failed) return null;

  return (
    <Box>
      <Box
        ref={hostRef}
        sx={{
          display: "flex",
          justifyContent: "center",
          minHeight: 44,
          opacity: disabled ? 0.6 : 1,
          pointerEvents: disabled ? "none" : "auto",
          "& iframe": { borderRadius: "12px" },
        }}
      />
      <Typography
        variant="caption"
        sx={{ display: "block", textAlign: "center", color: "text.secondary", mt: 0.5 }}
      >
        Secure sign-in with your Google account
      </Typography>
    </Box>
  );
}
