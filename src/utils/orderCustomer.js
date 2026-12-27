// Resolve displayable customer identity for an order, whatever shape the
// API returned. Registered orders carry a populated `userId` object
// ({ username, email, phone }); guest orders have `userId: null` and carry
// `guestContact` ({ name, email, phone }). Older/admin-enriched payloads may
// instead provide flat `customerName` / `customerEmail` / `customerPhone`.
//
// Fallback chain: registered name -> guest name -> shipping name ->
// flat customerName -> email -> "Unknown" (only when truly nothing exists).
const clean = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);

export function getOrderCustomer(order) {
  if (!order) return { name: "Unknown", email: null, phone: null, isGuest: false };

  const user = order.userId && typeof order.userId === "object" ? order.userId : null;
  const guest = order.guestContact || null;
  const shipping = order.shippingAddress || null;
  const isGuest =
    order.isGuest === true || (!user && !!guest?.email);

  const email =
    clean(user?.email) ||
    clean(guest?.email) ||
    clean(order.customerEmail) ||
    clean(order.user?.email) ||
    null;

  const name =
    clean(user?.username) ||
    clean(user?.name) ||
    clean(order.user?.name) ||
    clean(guest?.name) ||
    clean(shipping?.fullName) ||
    clean(shipping?.name) ||
    clean(order.customerName) ||
    email ||
    "Unknown";

  const phone =
    clean(guest?.phone) ||
    clean(shipping?.phone) ||
    clean(user?.phone) ||
    clean(order.customerPhone) ||
    clean(order.phone) ||
    null;

  return { name, email, phone, isGuest };
}

// Lowercase haystack for admin search-by-customer (name, email, phone).
export function orderCustomerSearchText(order) {
  const { name, email, phone } = getOrderCustomer(order);
  return [name, email, phone, order?.guestContact?.name, order?.guestContact?.email]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}
