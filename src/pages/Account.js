import { useState, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  Avatar,
  Stack,
  Divider,
  CircularProgress,
  Alert,
  Paper,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import FavoriteIcon from "@mui/icons-material/Favorite";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import PhoneIcon from "@mui/icons-material/Phone";
import MapIcon from "@mui/icons-material/Map";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";

import { BrandLoader } from "../components/Loader";
import {
  useGetAddressesQuery,
  useGetWishlistQuery,
  useGetProfileQuery,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
  useUpdateAddressMutation,
  useRemoveFromWishlistMutation,
  useDeleteAccountMutation,
} from "../services/accountApi";
import Header from "../components/Header";
import SEOHead from "../components/SEOHead";
import { addToCart, clearCart, syncCartToBackend } from "../features/cartSlice";
import { logout } from "../features/authSlice";
import api from "../api/axios";
import { ToastContext } from "../context/ToastContext";
import { errMsg } from "../app/baseApi";

// Loyalty points / referrals are not live yet (nothing awards points or issues codes) — keep hidden until they are.
const SHOW_LOYALTY = false;

const ADDRESS_FIELDS = [
  { key: "label", label: "Label" },
  { key: "street", label: "Street" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "zipCode", label: "ZIP Code" },
  { key: "phone", label: "Phone" },
];

const EMPTY_LIST = [];

export default function Account() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Three cached, de-duplicated queries (shared with Checkout / product pages). Address and wishlist
  // changes below are optimistic; tag invalidation keeps every screen in sync with no manual refetch.
  const { data: addresses = EMPTY_LIST, isLoading: addressesLoading } = useGetAddressesQuery();
  const { data: wishlist = EMPTY_LIST, isLoading: wishlistLoading } = useGetWishlistQuery();
  const { data: profile = null, isLoading: profileLoading } = useGetProfileQuery();
  const loading = addressesLoading || wishlistLoading || profileLoading;
  const [deleteAddress] = useDeleteAddressMutation();
  const [setDefaultAddress] = useSetDefaultAddressMutation();
  const [updateAddress] = useUpdateAddressMutation();
  const [removeFromWishlist] = useRemoveFromWishlistMutation();
  const [copiedCode, setCopiedCode] = useState(false);
  const authUser = useSelector((s) => s.auth.user);
  const { addSuccess } = useContext(ToastContext);

  // ── Account deletion (danger zone) ──
  const [deleteAccount, { isLoading: deletingAccount }] = useDeleteAccountMutation();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");

  // Logout used to live only in the mobile drawer (removed 2026-12-28);
  // the Account tab is its home now. Mirrors Header's logout.
  const handleLogout = async () => {
    try { await dispatch(syncCartToBackend()); } catch { /* ignore */ }
    try { await api.post("/api/auth/logout"); } catch { /* proceed */ }
    dispatch(logout());
    dispatch(clearCart());
    try { localStorage.removeItem("redirectAfterLogin"); } catch { /* ignore */ }
    navigate("/login");
  };

  const closeDeleteModal = () => {
    if (deletingAccount) return;
    setShowDeleteModal(false);
    setDeletePassword("");
    setDeleteError("");
  };

  const isGoogleOnly =
    (profile?.authProvider || authUser?.authProvider) === "google";
  const deleteReady = isGoogleOnly
    ? deletePassword.trim().toUpperCase() === "DELETE"
    : Boolean(deletePassword);

  const handleDeleteAccount = async () => {
    if (!deleteReady) {
      setDeleteError(
        isGoogleOnly
          ? "Type DELETE to confirm."
          : "Please enter your current password.",
      );
      return;
    }
    setDeleteError("");
    try {
      await deleteAccount(
        isGoogleOnly ? { confirmDelete: true } : { password: deletePassword },
      ).unwrap();
    } catch (err) {
      setDeleteError(errMsg(err, "Account deletion failed. Please try again."));
      return;
    }
    // The server has deleted the account, revoked every session and cleared
    // the auth cookies. Mirror Header's logout locally (logout() also wipes
    // the RTK Query cache via the store listener), then go home.
    dispatch(logout());
    dispatch(clearCart());
    try { localStorage.removeItem("redirectAfterLogin"); } catch { /* ignore */ }
    addSuccess("Your account has been deleted.", "Account deleted");
    navigate("/", { replace: true });
  };

  const [editingAddress, setEditingAddress] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const handleCopyReferral = useCallback(() => {
    const code = profile?.referralCode || authUser?.referralCode;
    if (!code) return;
    navigator.clipboard.writeText(code).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    });
  }, [profile, authUser]);

  const handleDeleteAddress = async (id) => {
    try {
      await deleteAddress(id).unwrap();
    } catch {
      /* ignore */
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await setDefaultAddress(id).unwrap();
    } catch {
      /* ignore */
    }
  };

  const openEdit = (addr) => {
    setEditingAddress({ ...addr });
    setShowEditModal(true);
  };

  const saveEdit = async () => {
    try {
      const { _id, ...fields } = editingAddress;
      await updateAddress({ id: _id, ...fields }).unwrap();
      setShowEditModal(false);
    } catch {
      /* ignore */
    }
  };

  const handleRemoveWishlist = async (productId) => {
    try {
      await removeFromWishlist(productId).unwrap();
    } catch {
      /* ignore */
    }
  };

  const moveToCart = (product) => {
    dispatch(addToCart({ product, quantity: 1 }));
    navigate("/checkout");
  };

  const tierColors = {
    bronze: { bg: "#fef3c7", color: "#6b4a00" },
    silver: { bg: "#f1f5f9", color: "#475569" },
    gold: { bg: "#fffbeb", color: "#8a5a00" },
  };

  return (
    <Box sx={{ bgcolor: "grey.50", minHeight: "100vh" }}>
      <SEOHead
        title="My Account | Infinity Craft Space"
        description="Manage your Infinity Craft Space account — addresses, wishlist and order details."
        noindex
      />
      <Header />
      <Container component="main" id="main-content" tabIndex={-1} maxWidth="lg" className="account-page" sx={{ py: { xs: 2, sm: 4 }, px: { xs: 2, sm: 3 } }}>
        {loading ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "50vh",
              gap: 2,
            }}
          >
            <BrandLoader size="lg" label="Loading your account" />
            <Typography variant="h6" sx={{ color: "text.secondary" }}>
              Loading your account…
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              Fetching addresses and wishlist
            </Typography>
          </Box>
        ) : (
          <>
            {/* Hero */}
            <Box className="account-hero" sx={{ textAlign: "center", mb: { xs: 2, sm: 4 } }}>
              <Avatar
                sx={{
                  width: { xs: 64, sm: 72 },
                  height: { xs: 64, sm: 72 },
                  bgcolor: "primary.main",
                  fontSize: "1.5rem",
                  fontWeight: 700,
                  mx: "auto",
                  mb: 2,
                }}
              >
                IC
              </Avatar>
              <Typography variant="h4" className="mt-page-title" sx={{ fontWeight: 700, fontSize: { xs: "1.6875rem", sm: "2.125rem" }, lineHeight: 1.25 }} gutterBottom>
                My Account
              </Typography>
              <Typography variant="body1" sx={{ color: "text.secondary", fontSize: { xs: "0.9375rem", sm: "1rem" } }}>
                Manage your addresses and wishlist
              </Typography>
              {/* Links displaced from the removed mobile drawer */}
              <Stack direction="row" spacing={1} sx={{ justifyContent: "center", flexWrap: "wrap", mt: 2 }}>
                <Button variant="outlined" onClick={() => navigate("/orders")} sx={{ minHeight: 44, textTransform: "none", fontWeight: 600 }}>
                  My Orders
                </Button>
                <Button variant="outlined" onClick={() => navigate("/blog")} sx={{ minHeight: 44, textTransform: "none", fontWeight: 600 }}>
                  Stories
                </Button>
                <Button variant="outlined" color="error" onClick={handleLogout} sx={{ minHeight: 44, textTransform: "none", fontWeight: 600 }}>
                  Logout
                </Button>
              </Stack>
            </Box>

            {/* Loyalty + Referral strip — hidden until the programme is built (SHOW_LOYALTY) */}
            {SHOW_LOYALTY && (profile || authUser) &&
              (() => {
                const pts =
                  profile?.loyaltyPoints ?? authUser?.loyaltyPoints ?? 0;
                const tier =
                  profile?.loyaltyTier ?? authUser?.loyaltyTier ?? "bronze";
                const code = profile?.referralCode ?? authUser?.referralCode;
                const credits =
                  profile?.referralCredits ?? authUser?.referralCredits ?? 0;
                const tc = tierColors[tier] || tierColors.bronze;

                return (
                  <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: { xs: 3, sm: 4 } }}>
                    {/* Loyalty points card */}
                    <Grid size={{ xs: 12, md: code ? 6 : 12 }}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: { xs: 2, sm: 3 },
                          border: "1px solid",
                          borderColor: "divider",
                          borderRadius: 2,
                          display: "flex",
                          gap: 2,
                          alignItems: "flex-start",
                        }}
                      >
                        <Box
                          sx={{
                            p: 1.5,
                            borderRadius: 2,
                            bgcolor: tc.bg,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <EmojiEventsIcon sx={{ color: tc.color, fontSize: 24 }} />
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="body2" sx={{ color: "text.secondary" }}>
                            Loyalty Points
                          </Typography>
                          <Typography variant="h5" sx={{ fontWeight: 700 }}>
                            {pts.toLocaleString()} pts
                          </Typography>
                          <Chip
                            label={`${tier.charAt(0).toUpperCase() + tier.slice(1)} member`}
                            size="small"
                            sx={{
                              bgcolor: tc.bg,
                              color: tc.color,
                              fontWeight: 600,
                              mt: 0.5,
                            }}
                          />
                          <Typography
                            variant="caption"
                            sx={{ color: "text.secondary", display: "block", mt: 1 }}
                          >
                            Earn points on every purchase. Redeem at checkout.
                          </Typography>
                        </Box>
                      </Paper>
                    </Grid>

                    {/* Referral card */}
                    {code && (
                      <Grid size={{ xs: 12, md: 6 }}>
                        <Paper
                          elevation={0}
                          sx={{
                            p: { xs: 2, sm: 3 },
                            border: "1px solid",
                            borderColor: "divider",
                            borderRadius: 2,
                            display: "flex",
                            gap: 2,
                            alignItems: "flex-start",
                          }}
                        >
                          <Box
                            sx={{
                              p: 1.5,
                              borderRadius: 2,
                              bgcolor: "#ede9fe",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            <CardGiftcardIcon sx={{ color: "#7b1e2b", fontSize: 24 }} />
                          </Box>
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="body2" sx={{ color: "text.secondary" }}>
                              Referral Code
                            </Typography>
                            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 0.5, flexWrap: "wrap" }}>
                              <Typography
                                variant="h6"
                                sx={{ fontWeight: 700,
                                  fontFamily: "monospace",
                                  bgcolor: "grey.100",
                                  px: 1.5,
                                  py: 0.5,
                                  borderRadius: 1,
                                }}
                              >
                                {code}
                              </Typography>
                              <IconButton
                                size="small"
                                onClick={handleCopyReferral}
                                title="Copy code"
                                aria-label="Copy referral code"
                                sx={{ minWidth: 40, minHeight: 40 }}
                              >
                                {copiedCode ? (
                                  <CheckCircleIcon sx={{ color: "#10b981", fontSize: 18 }} />
                                ) : (
                                  <ContentCopyIcon sx={{ fontSize: 18 }} />
                                )}
                              </IconButton>
                            </Stack>
                            {credits > 0 && (
                              <Typography variant="body2" sx={{ color: "#7b1e2b", mt: 0.5 }}>
                                ₹{credits} referral credits available
                              </Typography>
                            )}
                            <Typography
                              variant="caption"
                              sx={{ color: "text.secondary", display: "block", mt: 1 }}
                            >
                              Share your code — you both get ₹100 store credit when they order!
                            </Typography>
                          </Box>
                        </Paper>
                      </Grid>
                    )}
                  </Grid>
                );
              })()}

            <Grid container spacing={{ xs: 2, sm: 3 }}>
              {/* Address Book */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Card
                  elevation={0}
                  className="account-section"
                  sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2, height: "100%" }}
                >
                  <CardContent sx={{ p: 0 }}>
                    <Box
                      className="account-section__head"
                      sx={{
                        p: { xs: 2, sm: 3 },
                        display: "flex",
                        alignItems: "center",
                        gap: 2,
                        borderBottom: "1px solid",
                        borderColor: "divider",
                        bgcolor: "primary.50",
                      }}
                    >
                      <LocationOnIcon color="primary" sx={{ fontSize: 28 }} />
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          Address Book
                        </Typography>
                        <Typography variant="body2" sx={{ color: "text.secondary" }}>
                          Manage your delivery addresses
                        </Typography>
                      </Box>
                    </Box>

                    <Box className="account-section__body" sx={{ p: { xs: 2, sm: 3 } }}>
                      {addresses.length === 0 ? (
                        <Box
                          sx={{
                            textAlign: "center",
                            py: { xs: 4, sm: 6 },
                            color: "text.secondary",
                          }}
                        >
                          <LocationOnIcon sx={{ fontSize: 56, mb: 2, opacity: 0.3 }} />
                          <Typography variant="body1" sx={{ fontWeight: 500 }} gutterBottom>
                            No saved addresses yet
                          </Typography>
                          <Typography variant="body2">
                            Add an address to get started with deliveries
                          </Typography>
                        </Box>
                      ) : (
                        <Stack spacing={{ xs: 1.5, sm: 2 }} className="account-address-list">
                          {addresses.map((a) => (
                            <Paper
                              className="account-address-card"
                              key={a._id}
                              elevation={0}
                              sx={{
                                p: 2,
                                border: "1px solid",
                                borderColor: a.isDefault ? "primary.main" : "divider",
                                borderRadius: 2,
                                bgcolor: a.isDefault ? "primary.50" : "background.paper",
                              }}
                            >
                              <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
                                <Box>
                                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.5, flexWrap: "wrap", rowGap: 0.5 }}>
                                    <Typography variant="subtitle2" className="account-address-card__label" sx={{ fontWeight: 700 }}>
                                      {a.label || `${a.city}, ${a.state}`}
                                    </Typography>
                                    {a.isDefault && (
                                      <Chip
                                        className="account-default-chip"
                                        icon={<CheckCircleIcon />}
                                        label="Default"
                                        size="small"
                                        color="primary"
                                      />
                                    )}
                                  </Stack>
                                  <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", mb: 0.5 }}>
                                    <MapIcon sx={{ fontSize: 14, color: "text.secondary", flexShrink: 0, mt: 0.25 }} />
                                    <Typography variant="body2" className="account-address-card__body" sx={{ color: "text.secondary", overflowWrap: "anywhere", minWidth: 0 }}>
                                      {a.street}, {a.city}, {a.state} {a.zipCode}
                                    </Typography>
                                  </Stack>
                                  <Stack direction="row" sx={{ alignItems: "center" }} spacing={0.5}>
                                    <PhoneIcon sx={{ fontSize: 14, color: "text.secondary", flexShrink: 0 }} />
                                    <Typography variant="body2" className="account-address-card__phone" sx={{ color: "text.secondary" }}>
                                      {a.phone}
                                    </Typography>
                                  </Stack>
                                </Box>
                              </Stack>
                              <Stack direction="row" spacing={1} className="account-actions" sx={{ mt: 2, flexWrap: "wrap" }}>
                                <Button
                                  className="account-action"
                                  size="small"
                                  variant="outlined"
                                  startIcon={<EditIcon />}
                                  onClick={() => openEdit(a)}
                                  sx={{ minHeight: { xs: 44, sm: "auto" }, flex: { xs: "1 1 auto", sm: "0 1 auto" } }}
                                >
                                  Edit
                                </Button>
                                {!a.isDefault && (
                                <Button
                                  className="account-action"
                                  size="small"
                                  variant="outlined"
                                  color="success"
                                  startIcon={<CheckCircleIcon />}
                                  onClick={() => handleSetDefault(a._id)}
                                  sx={{ minHeight: { xs: 44, sm: "auto" }, flex: { xs: "1 1 auto", sm: "0 1 auto" } }}
                                >
                                  Set Default
                                </Button>
                                )}
                                <Button
                                  className="account-action account-action--delete"
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  startIcon={<DeleteIcon />}
                                  onClick={() => handleDeleteAddress(a._id)}
                                  sx={{ minHeight: { xs: 44, sm: "auto" }, flex: { xs: "1 1 auto", sm: "0 1 auto" } }}
                                >
                                  Delete
                                </Button>
                              </Stack>
                            </Paper>
                          ))}
                        </Stack>
                      )}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>

              {/* Wishlist */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Card
                  elevation={0}
                  className="account-section"
                  sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2, height: "100%" }}
                >
                  <CardContent sx={{ p: 0 }}>
                    <Box
                      className="account-section__head"
                      sx={{
                        p: { xs: 2, sm: 3 },
                        display: "flex",
                        alignItems: "center",
                        gap: 2,
                        borderBottom: "1px solid",
                        borderColor: "divider",
                        bgcolor: "error.50",
                      }}
                    >
                      <FavoriteIcon color="error" sx={{ fontSize: 28 }} />
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          Wishlist
                        </Typography>
                        <Typography variant="body2" sx={{ color: "text.secondary" }}>
                          Your favorite products
                        </Typography>
                      </Box>
                    </Box>

                    <Box className="account-section__body" sx={{ p: { xs: 2, sm: 3 } }}>
                      {wishlist.length === 0 ? (
                        <Box
                          sx={{
                            textAlign: "center",
                            py: { xs: 4, sm: 6 },
                            color: "text.secondary",
                          }}
                        >
                          <FavoriteIcon sx={{ fontSize: 56, mb: 2, opacity: 0.3 }} />
                          <Typography variant="body1" sx={{ fontWeight: 500 }} gutterBottom>
                            Your wishlist is empty
                          </Typography>
                          <Typography variant="body2">
                            Add products you love to save them for later
                          </Typography>
                        </Box>
                      ) : (
                        <Stack spacing={{ xs: 1.5, sm: 2 }}>
                          {wishlist.map((p) => (
                            <Paper
                              className="account-wishlist-card"
                              key={p._id}
                              elevation={0}
                              sx={{
                                p: 2,
                                border: "1px solid",
                                borderColor: "divider",
                                borderRadius: 2,
                              }}
                            >
                              <Typography variant="subtitle2" sx={{ fontWeight: 700, overflowWrap: "anywhere" }} gutterBottom>
                                {p.name}
                              </Typography>
                              <Typography variant="h6" color="primary" sx={{ fontWeight: 700, mb: 1.5 }}>
                                ₹{p.price}
                              </Typography>
                              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                                <Button
                                  className="account-action"
                                  size="small"
                                  variant="contained"
                                  color="primary"
                                  startIcon={<ShoppingCartIcon />}
                                  onClick={() => moveToCart(p)}
                                  sx={{ minHeight: { xs: 44, sm: "auto" }, flex: { xs: "1 1 auto", sm: "0 1 auto" } }}
                                >
                                  Add to Cart
                                </Button>
                                <Button
                                  className="account-action account-action--delete"
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  startIcon={<DeleteIcon />}
                                  onClick={() => handleRemoveWishlist(p._id)}
                                  sx={{ minHeight: { xs: 44, sm: "auto" }, flex: { xs: "1 1 auto", sm: "0 1 auto" } }}
                                >
                                  Remove
                                </Button>
                              </Stack>
                            </Paper>
                          ))}
                        </Stack>
                      )}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {/* Danger zone: account deletion (Google Play requirement) */}
            <Card
              elevation={0}
              className="account-danger"
              sx={{
                border: "1px solid",
                borderColor: "error.main",
                borderRadius: 2,
                mt: { xs: 2, sm: 3 },
              }}
            >
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }} color="error" gutterBottom>
                  Delete account
                </Typography>
                <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
                  Permanently delete your account, saved addresses, wishlist and personal
                  details. Past orders are kept in anonymised form where tax and accounting
                  law requires it. This cannot be undone.
                </Typography>
                <Button
                  className="account-action"
                  variant="outlined"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={() => setShowDeleteModal(true)}
                  sx={{ minHeight: { xs: 44, sm: "auto" } }}
                >
                  Delete my account
                </Button>
              </CardContent>
            </Card>
          </>
        )}

        {/* Edit Address Modal */}
        <Dialog
          open={showEditModal}
          onClose={() => setShowEditModal(false)}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: { borderRadius: 2, m: { xs: 2, sm: 4 }, width: { xs: "calc(100% - 32px)", sm: "100%" }, maxHeight: { xs: "calc(100dvh - 32px)", sm: "calc(100% - 64px)" } } }}
        >
          <DialogTitle>
            <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
              <EditIcon />
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Edit Address
                </Typography>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  Update your delivery address
                </Typography>
              </Box>
            </Stack>
          </DialogTitle>
          <DialogContent dividers sx={{ px: { xs: 2, sm: 3 } }}>
            {editingAddress && (
              <Stack spacing={2} sx={{ pt: 1, "@media (max-width: 768px)": { "& .MuiInputBase-input": { fontSize: 16 }, "& .MuiFormControlLabel-root": { minHeight: 48 } } }}>
                {ADDRESS_FIELDS.map(({ key, label }) => (
                  <TextField
                    key={key}
                    label={label}
                    value={editingAddress[key] || ""}
                    onChange={(e) =>
                      setEditingAddress((prev) => ({
                        ...prev,
                        [key]: e.target.value,
                      }))
                    }
                    fullWidth
                    size="small"
                  />
                ))}
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={!!editingAddress.isDefault}
                      onChange={(e) =>
                        setEditingAddress((prev) => ({
                          ...prev,
                          isDefault: e.target.checked,
                        }))
                      }
                    />
                  }
                  label="Set as default"
                />
              </Stack>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2, gap: 1, "& .MuiButton-root": { "@media (max-width: 768px)": { minHeight: 48, flex: 1 } } }}>
            <Button
              variant="outlined"
              onClick={() => setShowEditModal(false)}
            >
              Cancel
            </Button>
            <Button variant="contained" onClick={saveEdit}>
              Save Changes
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Account Modal */}
        <Dialog
          open={showDeleteModal}
          onClose={closeDeleteModal}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: { borderRadius: 2, m: { xs: 2, sm: 4 }, width: { xs: "calc(100% - 32px)", sm: "100%" }, maxHeight: { xs: "calc(100dvh - 32px)", sm: "calc(100% - 64px)" } } }}
        >
          <DialogTitle>
            <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
              <DeleteIcon color="error" />
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Delete your account?
                </Typography>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  This cannot be undone
                </Typography>
              </Box>
            </Stack>
          </DialogTitle>
          <DialogContent dividers sx={{ px: { xs: 2, sm: 3 } }}>
            <Stack spacing={2} sx={{ pt: 1, "@media (max-width: 768px)": { "& .MuiInputBase-input": { fontSize: 16 } } }}>
              <Alert severity="warning">
                Your account, saved addresses, wishlist and personal details will be
                permanently deleted and you will be signed out everywhere. Past orders
                are retained in anonymised form for legal and tax reasons, and reviews
                or questions you posted will show as &ldquo;Deleted user&rdquo;.
              </Alert>
              {deleteError && <Alert severity="error">{deleteError}</Alert>}
              <TextField
                label={isGoogleOnly ? "Type DELETE to confirm" : "Current password"}
                type={isGoogleOnly ? "text" : "password"}
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !deletingAccount) handleDeleteAccount();
                }}
                autoComplete="current-password"
                fullWidth
                size="small"
                disabled={deletingAccount}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2, gap: 1, "& .MuiButton-root": { "@media (max-width: 768px)": { minHeight: 48, flex: 1 } } }}>
            <Button variant="outlined" onClick={closeDeleteModal} disabled={deletingAccount}>
              Keep my account
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={handleDeleteAccount}
              disabled={deletingAccount || !deleteReady}
              startIcon={deletingAccount ? <CircularProgress size={16} color="inherit" /> : <DeleteIcon />}
            >
              {deletingAccount ? "Deleting…" : "Delete account"}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}
