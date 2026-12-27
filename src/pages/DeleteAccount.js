import { Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import Header from "../components/Header";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";
import { useLaunchLock } from "../config/launch";
import "./content-page.css";

// Public account-deletion page (no sign-in required). This URL is the one
// given to Google Play Console's data-safety form:
//   https://infinitycraftspace.com/delete-account
// It must stay reachable without an account, including while the launch
// lock is on — see the route registration in App.js.

export const SUPPORT_EMAIL = "infinitycraftspacejsag@gmail.com";

const SECTIONS = [
  {
    title: "Delete your account in the app or on the website",
    body: "Sign in, go to My Account, scroll to \"Delete account\" at the bottom of the page, and confirm with your password. Your account is deleted straight away and you are signed out on all devices. This cannot be undone.",
  },
  {
    title: "Request deletion by email",
    body: `If you cannot sign in, email us at ${SUPPORT_EMAIL} from the email address on your account, with the subject "Delete my account". We may ask a question or two to confirm the account is yours. We will complete the deletion within 7 working days and reply to confirm once it is done.`,
  },
  {
    title: "What is deleted",
    list: [
      "Your name, email address, password and security questions.",
      "Saved addresses, wishlist and cart.",
      "Notification and push-notification registrations, stock alerts and newsletter subscription for your email.",
      "Chat history with our shopping assistant.",
    ],
  },
  {
    title: "What is anonymised",
    body: "Product reviews and questions you posted stay visible so other shoppers keep the benefit of them, but your name is replaced with \"Deleted user\" and your email address is removed.",
  },
  {
    title: "What we must keep, and why",
    body: "Order, invoice, payment and return records are retained in anonymised form for as long as Indian tax and accounting law requires, so we can meet our legal obligations and handle refunds or disputes about past purchases. They are no longer linked to your name or email address, and they are never used for marketing.",
  },
  {
    title: "After deletion",
    body: "You will not be able to sign in with your old email and password, and your order history will no longer be visible to you. You are welcome to create a new account or check out as a guest at any time. If you only want to stop marketing emails, use the unsubscribe link in any email instead of deleting your account.",
  },
];

export default function DeleteAccount() {
  const locked = useLaunchLock(); // before launch the rest of the site is unreachable, so keep the navigation inert

  return (
    <>
      <SEOHead
        title={`Delete Your Account - ${SEO_CONFIG.SITE_NAME}`}
        description="How to delete your InfinityCraftSpace account in the app, on the website, or by email — and what data is deleted, anonymised or retained."
        url={`${SEO_CONFIG.SITE_URL}/delete-account`}
        canonical={`${SEO_CONFIG.SITE_URL}/delete-account`}
      />
      <div className={locked ? "launch-blurred" : undefined} {...(locked ? { inert: "", "aria-hidden": "true" } : {})}>
        <Header />
      </div>
      <main className="cp-page" id="main-content" tabIndex={-1}>
        <div className="cp-container">
          {locked && (
            <p style={{ margin: "0 0 16px" }}>
              <Link to="/" className="cp-back" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                <FiArrowLeft aria-hidden="true" /> Back to the launch page
              </Link>
            </p>
          )}
          <div className="cp-card">
            <div className="cp-card-header">
              <div className="cp-eyebrow">Your data</div>
              <h1 className="cp-title">Delete Your Account</h1>
              <p className="cp-lead">
                You can delete your InfinityCraftSpace account at any time, in the app, on this
                website, or by email. Here is how, and exactly what happens to your data.
              </p>
            </div>
            <div className="cp-card-body cp-body">
              {SECTIONS.map((s) => (
                <div key={s.title}>
                  <h2 className="cp-section-heading">{s.title}</h2>
                  {s.body && <p>{s.body}</p>}
                  {s.list && <ul>{s.list.map((item) => <li key={item}>{item}</li>)}</ul>}
                </div>
              ))}

              <h2 className="cp-section-heading">Questions</h2>
              <p>
                Write to <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> and we will help.
                See also our <Link to="/privacy-policy">Privacy Policy</Link>.
              </p>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
