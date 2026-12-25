import { Navigate } from "react-router-dom";

/**
 * Security-question recovery has been replaced by an email code.
 * Old links to this page go to the current forgot-password flow.
 */
export default function SecurityVerification() {
  return <Navigate to="/forgot-password" replace />;
}
