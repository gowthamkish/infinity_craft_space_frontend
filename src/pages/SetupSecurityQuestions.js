import { Navigate } from "react-router-dom";

/**
 * Security questions are no longer collected — password recovery uses an
 * emailed code (/forgot-password). Old links go to the account page.
 */
export default function SetupSecurityQuestions() {
  return <Navigate to="/account" replace />;
}
