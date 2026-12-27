import { Navigate } from "react-router-dom";
import SEOHead from "../components/SEOHead";

/**
 * Security-question recovery has been replaced by an email code.
 * Old links to this page go to the current forgot-password flow.
 */
export default function SecurityVerification() {
  return (
    <>
      <SEOHead title="Security Verification | Infinity Craft Space" description="Verify your identity to recover your Infinity Craft Space account." noindex />
      <Navigate to="/forgot-password" replace />
    </>
  );
}
