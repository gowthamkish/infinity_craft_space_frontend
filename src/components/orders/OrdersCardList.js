import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import {
  FiShoppingBag, FiUser, FiCalendar, FiDollarSign, FiEye, FiEdit, FiMail,
} from "react-icons/fi";
import Chip from "@mui/material/Chip";
import { getOrderCustomer } from "../../utils/orderCustomer";

const OrdersCardList = ({
  filteredOrders,
  handleViewDetails,
  handleStatusUpdate,
  formatDate,
  formatCurrency,
  getStatusBadge,
}) => {
  return (
    <Box sx={{ display: { xs: "block", lg: "none" }, p: { xs: 1.5, sm: 2 } }}>
      {filteredOrders?.length > 0 && filteredOrders.map((order) => (
        <Card key={order._id || order.id}
          sx={{ mb: 2, borderRadius: "12px", border: "1px solid #f1f5f9" }} elevation={1}>
          <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2, gap: 1, flexWrap: "wrap" }}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Order #{order.orderNumber || order._id?.slice(-6)}
                </Typography>
                <Typography variant="caption" sx={{ color: "text.secondary" }}>
                  {order.items?.length || 0} items
                </Typography>
              </Box>
              {getStatusBadge(order.status)}
            </Box>

            <Stack spacing={1} sx={{ mb: 2 }}>
              {(() => { const customer = getOrderCustomer(order); return [
                { icon: <FiUser color="#10b981" />, text: customer.name, bold: true,
                  badge: customer.isGuest ? "Guest" : null },
                ...(customer.email ? [{ icon: <FiMail color="#64748b" />, text: customer.email }] : []),
                { icon: <FiCalendar color="#f59e0b" />, text: formatDate(order.createdAt || order.orderDate) },
                { icon: <FiDollarSign color="#059669" />, text: formatCurrency(order.totalAmount || order.total), bold: true, color: "#059669" },
              ]; })().map(({ icon, text, bold, color, badge }, i) => (
                <Box key={i} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  {icon}
                  <Typography variant="body2" sx={{ fontWeight: bold ? 600 : 400, color: color || "text.primary", overflowWrap: "anywhere", minWidth: 0 }}>
                    {text}
                  </Typography>
                  {badge && <Chip label={badge} size="small" variant="outlined" sx={{ height: 20, fontSize: "0.65rem" }} />}
                </Box>
              ))}
            </Stack>

            <Stack direction="row" spacing={1}>
              <Button variant="outlined" size="small" fullWidth
                startIcon={<FiEye size={14} />}
                onClick={() => handleViewDetails(order)}
                sx={{ borderRadius: "8px", borderColor: "#e2e8f0", color: "text.secondary", minHeight: { xs: 44, sm: "auto" } }}>
                View Details
              </Button>
              <Button variant="outlined" size="small" fullWidth
                startIcon={<FiEdit size={14} />}
                onClick={() => handleStatusUpdate(order)}
                sx={{ borderRadius: "8px", borderColor: "#e2e8f0", color: "text.secondary", minHeight: { xs: 44, sm: "auto" } }}>
                Update Status
              </Button>
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
};

export default OrdersCardList;
