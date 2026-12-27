import { Navigate } from "react-router-dom";
import SEOHead from "../components/SEOHead";

/**
 * Security questions are no longer collected — password recovery uses an
 * emailed code (/forgot-password). Old links go to the account page.
 */
export default function SetupSecurityQuestions() {
  return (
    <>
      <SEOHead title="Setup Security Questions | Infinity Craft Space" description="Set up account recovery for your Infinity Craft Space account." noindex />
      <Navigate to="/account" replace />
    </>
  );
}
