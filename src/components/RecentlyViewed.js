import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import MuiCard from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import { Link } from "react-router-dom";
import { FiX } from "react-icons/fi";
import { useRecentlyViewed } from "../hooks/useRecentlyViewed";
import EmptyState from "./EmptyState";
import OptimizedImage from "./OptimizedImage";
import { productPath } from "../utils/productLink";
import "../styles/designPatterns.css";

/**
 * RecentlyViewed Component
 * Displays recently viewed products with ability to clear
 */
const RecentlyViewed = ({ limit = 8 }) => {
  const { recentlyViewed, clearAll, removeProduct } = useRecentlyViewed();

  if (!recentlyViewed || recentlyViewed.length === 0) {
    return null;
  }

  const displayedProducts = recentlyViewed.slice(0, limit);

  return (
    <Box
      component="section"
      sx={{
        py: { xs: 4, sm: "var(--spacing-3xl)" },
        px: { xs: 2, sm: 0 },
        backgroundColor: "var(--bg-secondary)",
      }}
    >
      <Box>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "var(--spacing-xl)",
          }}
        >
          <Box
            component="h2"
            sx={{
              m: 0,
              fontWeight: 700,
              fontSize: { xs: "1.375rem", sm: "var(--font-size-2xl)" },
              lineHeight: 1.2,
            }}
          >
            Recently Viewed
          </Box>
          {recentlyViewed.length > 0 && (
            <Box
              component="button"
              type="button"
              className="ics-btn ics-btn--outline ics-btn--sm"
              sx={{ minHeight: { xs: 44, sm: "auto" }, flexShrink: 0 }}
              onClick={clearAll}
            >
              Clear History
            </Box>
          )}
        </div>

        <Grid container spacing={{ xs: 1.5, sm: 2 }}>

          {displayedProducts.map((product) => (
            <Grid key={product._id} size={{ xs: 6, md: 4, lg: 3 }}>
              <RecentlyViewedCard product={product} onRemove={removeProduct} />
            </Grid>
          ))}
        </Grid>

        {recentlyViewed.length > limit && (
          <div style={{ textAlign: "center", marginTop: "var(--spacing-xl)" }}>
            <p
              style={{
                color: "var(--text-secondary)",
                marginBottom: "var(--spacing-md)",
              }}
            >
              +{recentlyViewed.length - limit} more
            </p>
            <Link to="/recently-viewed" className="ics-btn ics-btn--outline" style={{ textDecoration: "none", display: "inline-block" }}>
              View All
            </Link>
          </div>
        )}
      </Box>
    </Box>
  );
};

// Individual Recently Viewed Card
const RecentlyViewedCard = ({ product, onRemove }) => {
  const handleRemoveFromHistory = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (onRemove) {
      onRemove(product._id);
    }
  };

  return (
    <MuiCard
      className="card-elevated card-hover h-100"
      style={{ position: "relative" }}
    >
      <div
        style={{
          position: "relative",
          aspectRatio: "1",
          overflow: "hidden",
          backgroundColor: "#f5f5f5",
        }}
      >
        <Link
          to={productPath(product)}
          aria-label={`View ${product.name}`}
          style={{ textDecoration: "none", color: "inherit", display: "block", height: "100%" }}
        >
          {product.images && product.images[0] ? (
            <OptimizedImage
              src={product.images[0].url}
              alt={product.name}
              width={300}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#e5e5e5",
                color: "#999",
              }}
            >
              No Image
            </div>
          )}

        </Link>

          {/* Remove button */}
          <Box
            component="button"
            type="button"
            onClick={handleRemoveFromHistory}
            aria-label={`Remove ${product.name} from recently viewed`}
            sx={{
              position: "absolute",
              top: 8,
              right: 8,
              background: "rgba(0,0,0,0.5)",
              border: "none",
              borderRadius: "50%",
              width: 40,
              height: 40,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "white",
              opacity: { xs: 0.92, md: 0 },
              transition: "opacity 0.3s ease",
              padding: 0,
              "&:hover, &:focus-visible": { opacity: 1 },
            }}
            title="Remove from history"
          >
            <FiX size={18} />
          </Box>
      </div>

      <CardContent sx={{ p: { xs: 1.75, sm: "var(--spacing-md)" } }}>
        <p
          style={{
            margin: 0,
            marginBottom: "var(--spacing-sm)",
            fontWeight: 600,
            fontSize: "0.875rem",
            lineHeight: 1.35,
            overflowWrap: "anywhere",
            color: "var(--text-primary)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            WebkitLineClamp: 2,
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            minHeight: "2.7em",
          }}
        >
          <Link to={productPath(product)} style={{ color: "inherit", textDecoration: "none" }}>{product.name}</Link>
        </p>

        <p
          style={{
            margin: 0,
            fontSize: "var(--font-size-lg)",
            fontWeight: 700,
            overflowWrap: "anywhere",
            color: "var(--color-primary)",
          }}
        >
          ₹{product.price.toLocaleString()}
        </p>
      </CardContent>
    </MuiCard>
  );
};

export default RecentlyViewed;
