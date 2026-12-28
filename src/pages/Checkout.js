import { useState, useEffect, useRef, useCallback, Fragment } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import { FiLock, FiCheck, FiArrowRight } from "react-icons/fi";
import "../styles/ember.css";
import "../styles/checkout.css";
import "./checkout/checkout-guest.css";
import {
  clearCart,
  updateCartItemQuantity,
  removeItemCompletely,
} from "../features/cartSlice";
import Header from "../components/Header";
import api from "../api/axios";
import { couponDiscount, buildCouponValidatePayload, loadAppliedCoupon, saveAppliedCoupon, clearAppliedCoupon } from "../utils/coupon";
import { useValidateCouponMutation } from "../services/engagementApi";
import { baseApi, errMsg } from "../app/baseApi";
import {
  useGetAddressesQuery,
  useAddAddressMutation,
  useDeleteAddressMutation,
} from "../services/accountApi";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";
import {
  trackBeginCheckout,
  trackAddShippingInfo,
  trackAddPaymentInfo,
  trackPurchase,
  trackPaymentFailed,
  trackViewCart,
} from "../utils/analytics";
import { CartReviewStep } from "./checkout/CartReviewStep";
import { ShippingStep } from "./checkout/ShippingStep";
import { PaymentStep } from "./checkout/PaymentStep";
import { ConfirmationStep } from "./checkout/ConfirmationStep";
import { EmptyCart } from "./checkout/EmptyCart";
import CustomOrderModal from "../components/CustomOrderModal";
import { buildGuestPayload, validateGuestDetails, isValidGuestEmail } from "../utils/guestCheckout";
import { inr } from "./checkout/ui";
import { isCustomItem } from "../components/CheckoutDeliveryPanel";
import { initialCheckoutStep } from "../utils/checkoutStart";

// A cart line is handcrafted if the product is flagged customizable (or matches the legacy keywords)
const isCustomProduct = isCustomItem;

const EMPTY_ADDRESSES = [];
const STEPS = ["Cart Review", "Shipping", "Payment", "Confirmation"];

export default function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const cartItems = useSelector((state) => state.cart.items);
  const user = useSelector((state) => state.auth.user);

  // Mobile /cart already reviewed the items — start at Shipping instead
  // of repeating Cart Review (see utils/checkoutStart.js; Back returns
  // to review/coupon, custom-item carts keep the full flow).
  const [currentStep, setCurrentStep] = useState(() =>
    initialCheckoutStep({
      fromCart: Boolean(location.state?.fromCart),
      isMobile: typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches,
      hasCustomItems: cartItems.some(isCustomProduct),
      itemCount: cartItems.length,
    }),
  );
  const [orderData, setOrderData] = useState(null);
  const [paymentData, setPaymentData] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(() => loadAppliedCoupon());

  const [shippingAddress, setShippingAddress] = useState({
    street: "",
    city: "",
    state: "",
    zipCode: "",
    country: "India",
    phone: "",
    label: "",
    isDefault: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // Saved addresses: cached and shared with the Account page; add/delete keep both in sync.
  const { data: savedAddresses = EMPTY_ADDRESSES, isLoading: loadingAddresses } = useGetAddressesQuery(
    undefined,
    { skip: !user, refetchOnMountOrArgChange: true },
  );
  const [addAddress] = useAddAddressMutation();
  const [deleteAddress] = useDeleteAddressMutation();
  const defaultAddressApplied = useRef(false);
  const [saveAddressToBook, setSaveAddressToBook] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  // Guest checkout: contact details collected in the shipping step when
  // there is no logged-in user. Phone lives in shippingAddress.phone (the
  // delivery phone) and doubles as the guest contact phone.
  const isGuest = !user;
  const [guestDetails, setGuestDetails] = useState({ name: "", email: "" });
  const guestPayload = isGuest
    ? buildGuestPayload({ ...guestDetails, phone: shippingAddress.phone })
    : null;

  const [shippingRate, setShippingRate] = useState(null);
  const [backendOrder, setBackendOrder] = useState(null);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customItems, setCustomItems] = useState([]);

  // Mobile sticky bar: steps whose primary action lives inside the step
  // component (shipping submit) register it here so the bar can mirror it
  // without DOM-click hacks. Cart/payment actions are owned by this file.
  const stickyActionRef = useRef(null);
  const [stickyDisabled, setStickyDisabled] = useState(false);
  const registerStickyAction = useCallback((action, disabled = false) => {
    stickyActionRef.current = action;
    setStickyDisabled((prev) => (prev === disabled ? prev : disabled));
  }, []);
  // Hide the sticky bar while a field is focused (on-screen keyboard up).
  const [fieldFocused, setFieldFocused] = useState(false);
  const paymentInFlightRef = useRef(false);

  const subtotal = cartItems.reduce((total, item) => total + item.totalPrice, 0);
  const discount = couponDiscount(appliedCoupon, subtotal);
  const discountedSubtotal = Math.round((subtotal - discount) * 100) / 100;
  const shipping = shippingRate?.rate || 0;
  // no taxes are charged — only shipping, which depends on distance. The server recomputes all of this.
  const total = Math.round((discountedSubtotal + shipping) * 100) / 100;

  const steps = [
    { number: 1, title: "Cart", sub: "Review your items" },
    { number: 2, title: "Shipping", sub: "Delivery details" },
    { number: 3, title: "Payment", sub: "Secure checkout" },
    { number: 4, title: "Confirmation", sub: "Order placed" },
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setShippingAddress((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveAddress = async () => {
    try {
      if (!user) { setError("Please login to save addresses"); return; }
      const payload = { ...shippingAddress };
      await addAddress(payload).unwrap();
      setSaveAddressToBook(false);
    } catch (err) {
      console.error("Failed to save address", errMsg(err));
      setError("Failed to save address");
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      if (!user) { setError("Please login to manage addresses"); return; }
      await deleteAddress(addressId).unwrap();
    } catch (err) {
      console.error("Failed to delete address", errMsg(err));
      setError("Failed to delete address");
    }
  };

  const selectSavedAddress = (addr) => {
    setShippingAddress({
      street: addr.street || "",
      city: addr.city || "",
      state: addr.state || "",
      zipCode: addr.zipCode || "",
      country: addr.country || "India",
      phone: addr.phone || "",
      label: addr.label || "",
      isDefault: !!addr.isDefault,
    });
    setSelectedAddressId(addr._id);
    setError(null);
  };

  // Pre-select the default saved address once, the first time addresses are available
  useEffect(() => {
    if (defaultAddressApplied.current || !savedAddresses.length) return;
    const defaultAddr = savedAddresses.find((a) => a.isDefault);
    if (defaultAddr) {
      defaultAddressApplied.current = true;
      selectSavedAddress(defaultAddr);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedAddresses]);

  useEffect(() => {
    if (cartItems.length > 0 && currentStep === 1) {
      trackViewCart(cartItems, total);
    } else if (cartItems.length > 0 && currentStep === 2) {
      // Arrived from the mobile cart screen, which was the review.
      trackBeginCheckout(cartItems, total);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleQuantityChange = (productId, newQuantity, stringSize) => {
    if (newQuantity > 0) {
      dispatch(updateCartItemQuantity({ productId, quantity: newQuantity, stringSize }));
    }
  };

  const handleRemoveItem = (productId, stringSize) => {
    dispatch(removeItemCompletely(stringSize != null ? { productId, stringSize } : productId));
  };

  // Which guest email the applied coupon was last validated against.
  // The coupon box lives on step 1, before guests type their email on
  // step 2 — so once a valid guest email appears (or changes), the coupon
  // is re-validated against it for accurate per-customer limits.
  const couponEmailRef = useRef(null);
  const [validateCoupon] = useValidateCouponMutation();

  const handleCouponApplied = (coupon) => {
    couponEmailRef.current =
      isGuest && isValidGuestEmail(guestDetails.email)
        ? guestDetails.email.trim().toLowerCase()
        : null;
    setAppliedCoupon(saveAppliedCoupon(coupon));
    setError(null);
  };

  const handleRemoveCoupon = () => {
    couponEmailRef.current = null;
    clearAppliedCoupon();
    setAppliedCoupon(null);
  };

  useEffect(() => {
    if (!isGuest || !appliedCoupon?.code || !isValidGuestEmail(guestDetails.email)) return;
    const email = guestDetails.email.trim().toLowerCase();
    if (couponEmailRef.current === email) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await validateCoupon(
          buildCouponValidatePayload({ code: appliedCoupon.code, cartTotal: subtotal, guestEmail: email }),
        ).unwrap();
        if (cancelled) return;
        if (result.success) {
          couponEmailRef.current = email;
          setAppliedCoupon(saveAppliedCoupon(result.data));
        } else {
          couponEmailRef.current = null;
          clearAppliedCoupon();
          setAppliedCoupon(null);
          setError(`${result.error || "This coupon can't be used with this email."} The coupon has been removed — please review your total.`);
        }
      } catch (err) {
        if (cancelled) return;
        couponEmailRef.current = null;
        clearAppliedCoupon();
        setAppliedCoupon(null);
        setError(`${err?.data?.error || "This coupon can't be used with this email."} The coupon has been removed — please review your total.`);
      }
    }, 800); // debounce while the guest is still typing their email
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGuest, appliedCoupon?.code, guestDetails.email]);

  const proceedToCheckout = () => {
    if (cartItems.length === 0) { setError("Your cart is empty!"); return; }
    const matched = cartItems.filter(isCustomProduct);
    if (matched.length > 0) {
      setCustomItems(matched);
      setShowCustomModal(true);
      return;
    }
    doMoveToShipping();
  };

  const doMoveToShipping = () => {
    trackBeginCheckout(cartItems, total);
    setCurrentStep(2);
    setError(null);
  };

  const handleGuestLoginClick = () => {
    try { localStorage.setItem("redirectAfterLogin", "/checkout"); } catch { /* ignore */ }
    navigate("/login");
  };

  const proceedToPayment = () => {
    if (isGuest) {
      const guestErrors = validateGuestDetails({ ...guestDetails, phone: shippingAddress.phone });
      if (Object.keys(guestErrors).length > 0) {
        setError(Object.values(guestErrors)[0]);
        return;
      }
    }
    const requiredFields = ["street", "city", "state", "zipCode", "phone"];
    const missingFields = requiredFields.filter((field) => !shippingAddress[field].trim());
    if (missingFields.length > 0) {
      setError(`Please fill in all required fields: ${missingFields.join(", ")}`);
      return;
    }
    trackAddShippingInfo(cartItems, total, "standard");
    setCurrentStep(3);
    setError(null);
  };

  const initializeRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => { resolve(true); };
      script.onerror = () => { resolve(false); };
      document.body.appendChild(script);
    });
  };

  const handlePayment = async () => {
    if (paymentInFlightRef.current) return; // sticky bar + in-page CTA can't double-submit
    if (isGuest && !guestPayload) {
      setError("Please add your name, email and phone number so we can send your order updates.");
      setCurrentStep(2);
      return;
    }
    paymentInFlightRef.current = true;
    setLoading(true);
    setError(null);
    trackAddPaymentInfo(cartItems, total, "razorpay");
    try {
      const res = await initializeRazorpay();
      if (!res) {
        setError("Razorpay SDK failed to load. Please check your internet connection.");
        paymentInFlightRef.current = false;
        setLoading(false);
        return;
      }
      const orderResponse = await api.post("/api/payment", {
        // Prices and shipping are recalculated on the server; only what to buy and where to ship is sent.
        currency: "INR",
        // Guests: contact details so the backend can create the order
        // without an account. Field name/shape: guest {name, email, phone}.
        ...(isGuest ? { guest: guestPayload } : {}),
        shippingAddress: isGuest
          ? { ...shippingAddress, phone: guestPayload.phone }
          : shippingAddress,
        items: cartItems.map((i) => ({ productId: i.product._id, quantity: i.quantity, stringSize: i.selectedStringSize ?? null, customNote: i.customNote || "" })),
        shippingCourierId: shippingRate?.courierId || null,
        couponCode: appliedCoupon?.code || null,
      });
      const { razorpayOrderId, currency, amountInPaise } = orderResponse.data.order;
      const orderId = orderResponse.data.order.id;

      const options = {
        key: orderResponse.data.razorpayKeyId,
        amount: amountInPaise,
        currency: currency,
        name: "Infinity Craft Space",
        description: "Order Payment",
        order_id: razorpayOrderId,
        handler: async function (response) {
          try {
            const verifyResponse = await api.post("/api/payment/verify-payment", {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              orderId: orderId,
              ...(isGuest ? { guest: guestPayload } : {}),
            });
            if (verifyResponse.data.success) {
              await completeOrder(response, verifyResponse.data.order, orderId);
            } else {
              console.error("Verification failed:", verifyResponse.data);
              setError("Your payment was received, but we could not confirm it instantly. Please do not pay again — check your email for confirmation, or contact support with your order ID.");
              trackPaymentFailed(cartItems, total, "Verification failed");
              paymentInFlightRef.current = false;
              setLoading(false);
            }
          } catch (error) {
            console.error("Payment verification error:", error.response?.data || error.message);
            setError("Your payment was received, but we could not confirm it instantly. Please do not pay again — check your email for confirmation, or contact support with your order ID.");
            paymentInFlightRef.current = false;
            setLoading(false);
          }
        },
        prefill: {
          name: user?.name || guestPayload?.name || "",
          email: user?.email || guestPayload?.email || "",
          contact: user?.phone || guestPayload?.phone || "",
        },
        theme: { color: "#10b981" },
        modal: {
          ondismiss: function () {
            paymentInFlightRef.current = false;
            setLoading(false);
            setError("Payment cancelled. Please try again to complete your order.");
          },
        },
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.open();
    } catch (error) {
      console.error("Payment initialization error:", error);
      console.error("Error details:", error.response?.data || error.message);
      if (error.response?.data?.couponError) {
        // Coupon no longer valid (expired, limit reached, already used…) — drop it so the total shown is what will be charged
        clearAppliedCoupon();
        setAppliedCoupon(null);
        setError(`${error.response.data.message}. The coupon has been removed — please review your total and pay again.`);
      } else {
        setError(error.response?.data?.message || "Failed to initialize payment. Please try again.");
      }
      paymentInFlightRef.current = false;
      setLoading(false);
    }
  };

  const completeOrder = async (paymentResponse, verifiedOrder = null, backendOrderId = null) => {
    try {
      setLoading(true);
      // The purchase changed orders and stock — drop cached copies so every screen refetches.
      dispatch(baseApi.util.invalidateTags(["Order", "Product", "Recommendation"]));
      // Prefer the verified backend order (server-priced) for everything the
      // confirmation shows; fall back to local cart maths only if the verify
      // response carried no order.
      const items = verifiedOrder?.items?.length
        ? verifiedOrder.items.map((item) => ({
            product: item.product?._id || item.product,
            productName: item.product?.name || item.productName || item.name,
            quantity: item.quantity,
            selectedStringSize: item.selectedStringSize ?? null,
            unitPrice: item.product?.price ?? item.unitPrice,
            totalPrice: item.totalPrice,
          }))
        : cartItems.map((item) => ({
            product: item.product._id,
            productName: item.product.name,
            quantity: item.quantity,
            selectedStringSize: item.selectedStringSize ?? null,
            unitPrice: item.product.price,
            totalPrice: item.totalPrice,
          }));
      const finalOrderData = {
        orderId: verifiedOrder?._id || backendOrderId || paymentResponse?.razorpay_order_id || `ORD-${Date.now()}`,
        items,
        subtotal: verifiedOrder?.subtotal ?? subtotal,
        discount: verifiedOrder?.discount?.amount ?? discount,
        couponCode: verifiedOrder?.discount?.code || appliedCoupon?.code || null,
        shipping: verifiedOrder?.shipping ?? shipping,
        total: verifiedOrder?.totalAmount ?? total,
        shippingAddress: verifiedOrder?.shippingAddress || shippingAddress,
        paymentDetails: {
          razorpay_order_id: paymentResponse?.razorpay_order_id,
          razorpay_payment_id: paymentResponse?.razorpay_payment_id,
          razorpay_signature: paymentResponse?.razorpay_signature,
          payment_status: verifiedOrder?.paymentStatus || paymentResponse?.status || "completed",
          method: paymentResponse?.method || "online",
        },
        orderDate: verifiedOrder?.createdAt || new Date().toISOString(),
        status: verifiedOrder?.status || "confirmed",
        guest: verifiedOrder?.guest || verifiedOrder?.guestDetails || guestPayload || null,
      };
      // Clears Redux cart and the persisted guest cart (localStorage).
      clearAppliedCoupon();
      dispatch(clearCart());
      paymentInFlightRef.current = false;
      if (verifiedOrder) setBackendOrder(verifiedOrder);
      setOrderData(finalOrderData);
      setPaymentData(paymentResponse);
      setCurrentStep(4);
      setError(null);
      trackPurchase(finalOrderData);
    } catch (err) {
      console.error("Order completion error:", err);
      setError(
        "Payment successful but there was an error finalizing the order. Please contact support with your payment ID: " +
          (paymentResponse?.razorpay_payment_id || paymentResponse?.payment_id),
      );
    } finally {
      paymentInFlightRef.current = false;
      setLoading(false);
    }
  };

  // Mobile sticky bar mirrors the current step's primary action.
  const stickyConfig = {
    1: { label: "Proceed to checkout", onClick: proceedToCheckout, disabled: cartItems.length === 0 },
    2: {
      label: "Continue to payment",
      onClick: () => stickyActionRef.current?.(),
      disabled: loading || stickyDisabled,
    },
    3: {
      label: loading ? "Processing…" : `Pay ${inr(total)}`,
      onClick: handlePayment,
      disabled: loading,
    },
  }[currentStep];

  const handleFocusCapture = (e) => {
    if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) setFieldFocused(true);
  };
  const handleBlurCapture = (e) => {
    if (!["INPUT", "TEXTAREA", "SELECT"].includes(e.relatedTarget?.tagName)) {
      setFieldFocused(false);
    }
  };

  if (cartItems.length === 0 && currentStep === 1) {
    return (
      <div className="ck">
        <Header />
        <EmptyCart navigate={navigate} />
      </div>
    );
  }

  return (
    <>
      {showCustomModal && (
        <CustomOrderModal
          customItems={customItems}
          onConfirm={() => { setShowCustomModal(false); doMoveToShipping(); }}
          onCancel={() => setShowCustomModal(false)}
        />
      )}
      <SEOHead
        title={`Checkout - ${currentStep === 1 ? "Review Cart" : currentStep === 2 ? "Shipping Details" : currentStep === 3 ? "Payment" : "Confirmation"}`}
        description="Complete your purchase with our secure checkout process. Review your order, add shipping details, and complete payment safely."
        keywords="checkout, secure payment, handmade gifts order, shipping details, order completion"
        url={`${SEO_CONFIG.SITE_URL}/checkout`}
        noindex={true}
        canonical={`${SEO_CONFIG.SITE_URL}/checkout`}
      />
      <div
        className={`ck ${stickyConfig ? "ck--has-sticky" : ""}`}
        onFocusCapture={handleFocusCapture}
        onBlurCapture={handleBlurCapture}
      >
        <Header />
        <main className="ck-container" id="main-content" tabIndex={-1}>
          <div className="ck-top">
            <div>
              <h1 className="ck-title">Checkout</h1>
              <p className="ck-title-sub">
                {currentStep === 4 ? "Your order is in — thank you!" : "Just a few steps to complete your order."}
              </p>
            </div>
            <span className="ck-secure"><FiLock size={15} aria-hidden="true" /> Secure &amp; encrypted checkout</span>
          </div>

          <ol className="ck-steps" aria-label="Checkout progress">
            {steps.map((step, i) => {
              const done = currentStep > step.number;
              const active = currentStep === step.number;
              return (
                <Fragment key={step.number}>
                  <li className={`ck-step ${done ? "is-done" : ""} ${active ? "is-active" : ""}`} aria-current={active ? "step" : undefined}>
                    <span className="ck-step-dot">{done ? <FiCheck size={18} aria-label="Completed" /> : step.number}</span>
                    <span className="ck-step-text">
                      <span className="ck-step-label">{step.title}</span>
                      <span className="ck-step-sub">{step.sub}</span>
                    </span>
                  </li>
                  {i < steps.length - 1 && <span className={`ck-line ${done ? "is-done" : ""}`} aria-hidden="true" />}
                </Fragment>
              );
            })}
          </ol>

          {currentStep === 1 && (
            <CartReviewStep
              cartItems={cartItems}
              subtotal={subtotal}
              total={total}
              error={error}
              proceedToCheckout={proceedToCheckout}
              navigate={navigate}
              handleQuantityChange={handleQuantityChange}
              handleRemoveItem={handleRemoveItem}
              onCouponApplied={handleCouponApplied}
              onRemoveCoupon={handleRemoveCoupon}
              appliedCoupon={appliedCoupon}
              guestEmail={isGuest ? guestDetails.email : null}
            />
          )}
          {currentStep === 2 && (
            <ShippingStep
              cartItems={cartItems}
              subtotal={subtotal}
              total={total}
              shippingAddress={shippingAddress}
              loadingAddresses={loadingAddresses}
              savedAddresses={savedAddresses}
              selectedAddressId={selectedAddressId}
              selectSavedAddress={selectSavedAddress}
              handleDeleteAddress={handleDeleteAddress}
              saveAddressToBook={saveAddressToBook}
              setSaveAddressToBook={setSaveAddressToBook}
              setShippingAddress={setShippingAddress}
              handleInputChange={handleInputChange}
              error={error}
              setCurrentStep={setCurrentStep}
              loading={loading}
              proceedToPayment={proceedToPayment}
              handleSaveAddress={handleSaveAddress}
              shippingRate={shippingRate}
              onShippingRateSelected={setShippingRate}
              discount={discount}
              couponCode={appliedCoupon?.code}
              isGuest={isGuest}
              guestDetails={guestDetails}
              onGuestDetailsChange={setGuestDetails}
              onGuestLoginClick={handleGuestLoginClick}
              registerStickyAction={registerStickyAction}
            />
          )}
          {currentStep === 3 && (
            <PaymentStep
              cartItems={cartItems}
              shippingAddress={shippingAddress}
              subtotal={subtotal}
              discount={discount}
              couponCode={appliedCoupon?.code}
              shipping={shipping}
              total={total}
              error={error}
              loading={loading}
              handlePayment={handlePayment}
              setCurrentStep={setCurrentStep}
              isGuest={isGuest}
              guestDetails={guestPayload}
            />
          )}
          {currentStep === 4 && (
            <ConfirmationStep
              orderData={orderData}
              paymentData={paymentData}
              shippingAddress={shippingAddress}
              total={total}
              navigate={navigate}
              backendOrder={backendOrder}
              isGuest={isGuest}
              guestDetails={orderData?.guest || guestPayload}
            />
          )}
        </main>

        {stickyConfig && !showCustomModal && (
          <div
            className={`ck-sticky-bar ${fieldFocused ? "is-keyboard" : ""}`}
            role="region"
            aria-label="Order total and continue"
          >
            <div className="ck-sticky-total">
              <small>{currentStep === 1 && !shippingRate ? "Total · + shipping" : "Total"}</small>
              <b>{inr(total)}</b>
            </div>
            <button
              type="button"
              className="ck-btn ck-btn--primary"
              onClick={stickyConfig.onClick}
              disabled={stickyConfig.disabled}
            >
              {stickyConfig.label} <FiArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
