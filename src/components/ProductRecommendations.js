import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardActions from "@mui/material/CardActions";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import { FiChevronRight } from "react-icons/fi";
import {
  useGetRecommendationsQuery,
  useGetBoughtTogetherQuery,
  useGetTrendingProductsQuery,
  useGetPopularProductsQuery,
} from "../services/productsApi";
import { SkeletonProductGrid } from "./SkeletonLoaders";
import OptimizedImage from "./OptimizedImage";
import { StarRating } from "./reviews/StarRating";
import { BRAND } from "../theme/muiTheme";
import { Link } from "react-router-dom";
import { productPath } from "../utils/productLink";
import { asArray } from "../utils/queryData";

const EMPTY_LIST = [];

/**
 * ProductRecommendations Component
 * Displays recommended products in multiple variations
 */
const ProductRecommendations = ({
  productId,
  title = "You May Also Like",
  limit = 6,
  type = "similar",
}) => {
  // Each recommendation type is its own cached query (shared across pages, de-duplicated);
  // only the one matching `type` actually runs.
  const similar = useGetRecommendationsQuery({ productId, limit }, { skip: type !== "similar" || !productId });
  const together = useGetBoughtTogetherQuery({ productId, limit }, { skip: type !== "boughtTogether" || !productId });
  const trending = useGetTrendingProductsQuery({ limit }, { skip: type !== "trending" });
  const popular = useGetPopularProductsQuery({ limit }, { skip: type !== "popular" });
  const active = { boughtTogether: together, trending, popular }[type] ?? similar;

  const loading = active.isLoading || (type === "similar" && !productId);
  const error = active.isError ? "Failed to load recommendations" : null;
  const products = Array.isArray(active.data) ? active.data : EMPTY_LIST;

  if (loading) {
    return (
      <Box component="section" sx={{ py: { xs: 4, sm: 6 }, px: { xs: 2, sm: 3, md: 4 }, backgroundColor: BRAND.charcoal[50] }}>
        <Typography
          variant="h5"
          sx={{ fontWeight: 700, mb: { xs: 2, sm: 3 }, color: BRAND.charcoal[900], fontSize: { xs: "1.375rem", sm: "clamp(1rem, 1.5vw, 1.25rem)" } }}
        >
          {title}
        </Typography>
        <SkeletonProductGrid count={Math.min(limit, 4)} />
      </Box>
    );
  }

  if (error || products.length === 0) {
    return null;
  }

  return (
    <Box component="section" sx={{ py: { xs: 4, sm: 6 }, px: { xs: 2, sm: 3, md: 4 }, pb: { xs: 10, sm: 6 }, backgroundColor: BRAND.charcoal[50] }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: { xs: 2, sm: 4 }, gap: 2,
        }}
      >
        <Typography
          variant="h5"
          sx={{ fontWeight: 700, color: BRAND.charcoal[900], fontSize: { xs: "1.375rem", sm: "clamp(1rem, 1.5vw, 1.25rem)" }, minWidth: 0, overflowWrap: "anywhere" }}
        >
          {title}
        </Typography>
        <Box
          component={Link}
          to="/products"
          sx={{
            color: BRAND.rose[800],
            textDecoration: "none",
            display: "flex",
            alignItems: "center",
            gap: "4px",
            fontWeight: 600, minHeight: { xs: 44, sm: "auto" }, alignItems: "center", fontSize: { xs: "0.875rem", sm: "1rem" }, flexShrink: 0,
            "&:hover": { textDecoration: "underline" },
          }}
        >
          View All <FiChevronRight size={18} />
        </Box>
      </Box>

      <Grid container spacing={{ xs: 1.5, sm: 3 }}>
        {products.map((product) => (
          <Grid key={product._id} size={{ xs: 6, sm: 6, md: 4, lg: 3 }}>
            <ProductRecommendationCard product={product} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

// Individual recommendation card component
const ProductRecommendationCard = ({ product }) => {
  const detailPath = productPath(product);

  return (
    <Card
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRadius: "16px",
        boxShadow: "0 4px 16px rgba(123, 30, 43,0.08)",
        transition: "box-shadow 0.3s ease, transform 0.3s ease",
        "&:hover": {
          boxShadow: "0 8px 32px rgba(123, 30, 43,0.18)",
          transform: "translateY(-4px)",
        },
      }}
    >
      {/* Image area */}
      <Box
        component={Link}
        to={detailPath}
        aria-label={`View ${product.name}`}
        style={{ aspectRatio: "1" }}
        sx={{
          position: "relative",
          display: "block",
          overflow: "hidden",
          backgroundColor: "#f5f5f5",
        }}
        onMouseEnter={(e) => {
          const img = e.currentTarget.querySelector("img");
          if (img) img.style.transform = "scale(1.05)";
        }}
        onMouseLeave={(e) => {
          const img = e.currentTarget.querySelector("img");
          if (img) img.style.transform = "scale(1)";
        }}
      >
        {product.images && product.images[0] ? (
          <OptimizedImage
            src={product.images[0].url}
            alt={product.name}
            width={300}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transition: "transform 0.3s ease",
            }}
          />
        ) : (
          <Box
            sx={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#e5e5e5",
              color: "text.secondary",
            }}
          >
            No Image
          </Box>
        )}

        {product.stock > 0 && product.stock <= 5 && (
          <Chip
            label={`Only ${product.stock} left`}
            size="small"
            sx={{
              position: "absolute",
              top: 8,
              right: 8,
              backgroundColor: BRAND.rose[800],
              color: "white",
              fontWeight: 700,
              fontSize: { xs: "0.75rem", sm: "0.7rem" }, maxWidth: "calc(100% - 16px)",
            }}
          />
        )}
      </Box>

      <CardContent
        sx={{
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
          p: { xs: 1.75, sm: 2 },
        }}
      >
        <Typography
          variant="body2"
          component={Link}
          to={detailPath}
          sx={{
            fontWeight: 600,
            textDecoration: "none",
            color: BRAND.charcoal[900],
            overflow: "hidden",
            textOverflow: "ellipsis",
            WebkitLineClamp: 2,
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            minHeight: { xs: "2.7em", sm: "2.8em" }, lineHeight: { xs: 1.35, sm: 1.65 }, fontSize: { xs: "0.875rem", sm: "0.875rem" }, overflowWrap: "anywhere",
            mb: 1,
          }}
        >
          {product.name}
        </Typography>

        {product.ratingCount > 0 && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 1 }}>
            <StarRating rating={product.averageRating} size="0.85rem" />
            <Typography variant="caption" sx={{ color: "text.secondary", fontSize: { xs: "0.75rem", sm: "0.75rem" } }}>
              ({product.ratingCount})
            </Typography>
          </Box>
        )}

        <Typography
          variant="body1"
          sx={{
            fontWeight: 700,
            color: BRAND.rose[800],
            mt: "auto",
            mb: 0, fontSize: { xs: "1rem", sm: "1rem" }, overflowWrap: "anywhere",
          }}
        >
          ₹{product.price.toLocaleString()}
        </Typography>
      </CardContent>

      <CardActions sx={{ p: { xs: 1.75, sm: 2 }, pt: 0 }}>
        <Button
          component={Link}
          to={detailPath}
          fullWidth
          variant="contained"
          sx={{
            background: `linear-gradient(135deg, ${BRAND.rose[800]} 0%, ${BRAND.gold[500]} 100%)`,
            color: "white",
            borderRadius: "10px",
            fontWeight: 600, minHeight: { xs: 44, sm: "auto" }, fontSize: "0.875rem", whiteSpace: "normal", lineHeight: 1.2,
            textTransform: "none",
            "&:hover": {
              background: `linear-gradient(135deg, #5e1420 0%, #a8882e 100%)`,
            },
          }}
        >
          View Product
        </Button>
      </CardActions>
    </Card>
  );
};

export default ProductRecommendations;
export { ProductRecommendationCard };
