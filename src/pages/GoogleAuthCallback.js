import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Box, Button, CircularProgress, Typography } from "@mui/material";
import { googleExchangeLogin } from "../features/authSlice";
import usePostLogin from "../hooks/usePostLogin";
import {
  readGoogleCodeVerifier,
  clearGoogleCodeVerifier,
} from "../utils/googleAuth";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";
import { BrandLoader } from "../components/Loader";

// Landing route for the Android Google flow deep link
// (com.infinitycraftspace.app://auth?code=... -> here). Exchanges the
// one-time code for the normal session, then merges guest cart/wishlist
// exactly like password login.
export default function GoogleAuthCallback() {
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const finishLogin = usePostLogin();
  const [error, setError] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const code = params.get("code");
    // Strip the one-time code from the URL immediately so it cannot leak
    // via history, screenshots or analytics page_location.
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch { /* ignore */ }
    if (!code) {
      setError("Google sign-in expired. Please try again.");
      return;
    }
    (async () => {
      try {
        // Close the custom tab if it is still showing over the app.
        try {
          const { Browser } = await import("@capacitor/browser");
          await Browser.close();
        } catch {
          /* web / already closed */
        }
        const codeVerifier = await readGoogleCodeVerifier();
        const data = await dispatch(
          googleExchangeLogin({ code, codeVerifier }),
        ).unwrap();
        await clearGoogleCodeVerifier();
        await finishLogin(data);
      } catch (err) {
        await clearGoogleCodeVerifier();
        setError(
          typeof err === "string"
            ? err
            : "Google sign-in failed. Please try again or use email and password.",
        );
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <SEOHead
        title={`Signing in · ${SEO_CONFIG.SITE_NAME}`}
        description="Completing Google sign-in."
        noindex={true}
        canonical={`${SEO_CONFIG.SITE_URL}/login`}
      />
      <Box
        sx={{
          minHeight: "60vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
          p: 3,
          textAlign: "center",
        }}
      >
        {error ? (
          <>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Google sign-in didn’t finish
            </Typography>
            <Typography color="text.secondary">{error}</Typography>
            <Button
              variant="contained"
              color="primary"
              onClick={() => navigate("/login")}
              sx={{ height: 48, borderRadius: "12px", px: 4 }}
            >
              Back to sign in
            </Button>
          </>
        ) : (
          <>
            <BrandLoader size="lg" label="Signing you in with Google" />
            <Typography color="text.secondary">
              Signing you in with Google…
            </Typography>
          </>
        )}
      </Box>
    </>
  );
}
