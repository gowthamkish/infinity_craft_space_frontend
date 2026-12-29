import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Grid from "@mui/material/Grid";
import { useSelector } from "react-redux";
import {
  FiRefreshCw,
  FiArrowLeft,
  FiPackage,
  FiMapPin,
  FiShoppingBag,
} from "react-icons/fi";
import Header from "../components/Header";
import SEOHead from "../components/SEOHead";
import TrackingTimeline from "../components/TrackingTimeline";
import api from "../api/axios";
import "./TrackOrder.css";

const STATUS_ICON = {
  confirmed: "✅",
  processing: "⏳",
  shipped: "🚚",
  out_for_delivery: "🛵",
  delivered: "🏠",
  cancelled: "❌",
  returned: "🔄",
  pending: "🕐",
};

function fmtCurrency(n) {
  return `₹${Number(n || 0).toFixed(2)}`;
}

function fmtDate(raw) {
  if (!raw) return "—";
  return new Date(raw).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function TrackOrder() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);

  const [order, setOrder] = useState(null);
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [guestContact, setGuestContact] = useState("");
  const [needsGuestVerification, setNeedsGuestVerification] = useState(false);

  const fetchTracking = useCallback(
    async (isRefresh = false, contact = "") => {
      if (!orderId) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const trimmed = contact.trim();
        const res = trimmed
          ? await api.post(`/api/shipping/track`, {
              orderId,
              ...(trimmed.includes("@") ? { email: trimmed } : { phone: trimmed }),
            })
          : await api.get(`/api/shipping/track/${orderId}`);
        setOrder(res.data.order);
        setTracking(res.data.tracking);
        setLastUpdated(new Date());
      } catch (err) {
        if (!user && !contact.trim()) {
          // Guest: ask for the email/phone used at checkout instead of login.
          setNeedsGuestVerification(true);
          setLoading(false);
          setRefreshing(false);
          return;
        }
        setError(
          err.response?.data?.error ||
            "Failed to fetch tracking information. Please try again.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [orderId, user],
  );

  useEffect(() => {
    fetchTracking();
  }, [orderId, user, fetchTracking]);

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="to-page">
        <SEOHead
          title="Track Your Order | Infinity Craft Space"
          description="Track your Infinity Craft Space order — shipment status and delivery updates."
          noindex
        />
        <Header />
        <div className="to-hero">
          <div className="to-hero-icon">🚚</div>
          <h1>Track Your Order</h1>
          <p>Loading shipment details…</p>
        </div>
        <main className="to-container" id="main-content" tabIndex={-1}>
          <div className="to-card">
            <div className="to-card-body">
              <div className="to-skeleton" style={{ height: 100, marginBottom: 24 }} />
              <div className="to-skeleton" style={{ height: 200 }} />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (needsGuestVerification && !order) {
    return (
      <div className="to-page">
        <SEOHead
          title="Track Your Order | Infinity Craft Space"
          description="Track your Infinity Craft Space order — shipment status and delivery updates."
          noindex
        />
        <Header />
        <main className="to-container to-container--narrow" id="main-content" tabIndex={-1}>
          <div className="to-card">
            <div className="to-card-body">
              <h2>Track your order</h2>
              <p>
                Enter the email address or phone number you used at checkout to
                see tracking for order #{String(orderId).slice(-8).toUpperCase()}.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (guestContact.trim()) fetchTracking(false, guestContact);
                }}
              >
                <label className="to-guest-label" htmlFor="to-guest-contact">
                  Email or phone number
                </label>
                <input
                  id="to-guest-contact"
                  className="to-guest-input"
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  value={guestContact}
                  onChange={(e) => setGuestContact(e.target.value)}
                  placeholder="you@example.com or 98765 43210"
                  required
                />
                {error && <p className="to-guest-error" role="alert">{error}</p>}
                <button
                  type="submit"
                  className="to-btn to-btn--primary to-btn--block"
                  disabled={loading || !guestContact.trim()}
                >
                  {loading ? "Checking…" : "View tracking"}
                </button>
              </form>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error && !needsGuestVerification) {
    return (
      <div className="to-page">
        <SEOHead
          title="Track Your Order | Infinity Craft Space"
          description="Track your Infinity Craft Space order — shipment status and delivery updates."
          noindex
        />
        <Header />
        <main className="to-container to-container--narrow" id="main-content" tabIndex={-1}>
          <div className="to-card to-error">
            <div className="to-error-emoji">😕</div>
            <h2>Could not load tracking</h2>
            <p>{error}</p>
            <div className="to-error-actions">
              <button className="to-btn to-btn--primary" onClick={() => fetchTracking()}>
                <FiRefreshCw size={15} /> Try again
              </button>
              <button className="to-btn" onClick={() => navigate(user ? "/orders" : "/products")}>
                <FiArrowLeft size={15} /> {user ? "Back to Orders" : "Continue shopping"}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const status = order?.status || "pending";
  const badgeClass = `to-status-badge to-status-badge--${status}`;

  return (
    <div className="to-page">
      <SEOHead
        title="Track Your Order | Infinity Craft Space"
        description="Track your Infinity Craft Space order — shipment status and delivery updates."
        noindex
      />
      <Header />

      <div className="to-hero">
        <div className="to-hero-icon">🚚</div>
        <h1>Track Your Order</h1>
        <p>Order #{String(orderId).slice(-8).toUpperCase()}</p>
      </div>

      <main className="to-container" id="main-content" tabIndex={-1}>
        {/* ── Action row ── */}
        <div className="to-actions">
          <button
            className="to-btn"
            onClick={() => navigate(user ? "/orders" : "/products")}
          >
            <FiArrowLeft size={15} /> {user ? "My Orders" : "Continue shopping"}
          </button>

          <div className="to-actions-right">
            {lastUpdated && (
              <span className="to-updated">Updated {lastUpdated.toLocaleTimeString("en-IN")}</span>
            )}
            <button
              className="to-btn"
              onClick={() => fetchTracking(true, guestContact)}
              disabled={refreshing}
            >
              <FiRefreshCw
                size={14}
                className={refreshing ? "to-refresh-btn--loading" : ""}
              />
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        <Grid container spacing={3}>
          {/* ── Left: Tracking ── */}
          <Grid size={{ xs: 12, lg: 8 }}>
            {/* Order status card */}
            <div className="to-card">
              <div className="to-card-header to-card-header--dark">
                <FiPackage size={16} />
                Shipment Status
              </div>
              <div className="to-card-body">
                <div className="to-status-row">
                  <div className={badgeClass}>
                    {STATUS_ICON[status] || "📦"}{" "}
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </div>
                  {order?.estimatedDelivery && (
                    <span className="to-eta">
                      Est. delivery: <strong>{fmtDate(order.estimatedDelivery)}</strong>
                    </span>
                  )}
                </div>
                <TrackingTimeline order={order} tracking={tracking} />
              </div>
            </div>
          </Grid>

          {/* ── Right: Order Summary ── */}
          <Grid size={{ xs: 12, lg: 4 }}>
            {/* Shipping address */}
            <div className="to-card">
              <div className="to-card-header to-card-header--maroon">
                <FiMapPin size={16} />
                Delivery Address
              </div>
              <div className="to-card-body">
                {order?.shippingAddress ? (
                  <address className="to-address">
                    <span>{order.shippingAddress.street}</span>
                    <span>
                      {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}
                    </span>
                    <span>{order.shippingAddress.country}</span>
                    <span className="to-address-phone">📞 {order.shippingAddress.phone || "Phone not provided"}</span>
                  </address>
                ) : (
                  <p className="to-muted">Address details not available.</p>
                )}
              </div>
            </div>

            {/* Order items summary */}
            <div className="to-card">
              <div className="to-card-header to-card-header--teal">
                <FiShoppingBag size={16} />
                Order Summary
              </div>
              <div className="to-card-body">
                <div className="to-order-meta">
                  <div className="to-meta-item">
                    <span className="to-meta-label">Order placed</span>
                    <span className="to-meta-value">
                      {fmtDate(order?.createdAt)}
                    </span>
                  </div>
                  <div className="to-meta-item">
                    <span className="to-meta-label">Total amount</span>
                    <span className="to-meta-value to-meta-value--total">
                      {fmtCurrency(order?.totalAmount)}
                    </span>
                  </div>
                  {/* Shiprocket courier/AWB display — re-enable when integrated */}
                </div>

                {user && (
                  <button className="to-btn to-btn--block" onClick={() => navigate("/orders")}>
                    <FiArrowLeft size={15} /> View all orders
                  </button>
                )}
              </div>
            </div>
          </Grid>
        </Grid>
      </main>
    </div>
  );
}
