import { Navigate } from "react-router-dom";
import SEOHead from "../components/SEOHead";

/**
 * Password reset now happens in one place: /forgot-password emails a
 * 6-digit code and takes the new password on the same page. This route
 * stays so old links/bookmarks land in the right flow.
 */
export default function ResetPassword() {
  return (
    <>
      <SEOHead title="Reset Password | Infinity Craft Space" description="Reset your Infinity Craft Space account password." noindex />
      <Navigate to="/forgot-password" replace />
    </>
  );
}
