import React, { useState, useCallback, memo } from "react";
import Box from "@mui/material/Box";
import { DotsLoader } from "./Loader";
import { PLACEHOLDER_SRC } from "../utils/imageFallback";
import { buildCloudinaryUrl } from "../utils/cloudinary";


const OptimizedImage = memo(
  ({
    src,
    alt = "Product Image",
    fallbackSrc = PLACEHOLDER_SRC,
    className,
    style,
    loading = "lazy",
    width,        // desired display width in px — used for Cloudinary resize
    onLoad,
    onError,
    ...props
  }) => {
    const optimizedSrc = buildCloudinaryUrl(src, width);
    const [imageLoading, setImageLoading] = useState(true);
    const [imageSrc, setImageSrc] = useState(optimizedSrc || src);
    const [hasError, setHasError] = useState(false);

    const handleImageLoad = useCallback(
      (e) => {
        setImageLoading(false);
        setHasError(false);
        if (onLoad) onLoad(e);
      },
      [onLoad],
    );

    const handleImageError = useCallback(
      (e) => {
        setImageLoading(false);
        setHasError(true);
        setImageSrc(fallbackSrc);
        if (onError) onError(e);
      },
      [fallbackSrc, onError],
    );

    const imageStyle = {
      ...style,
      opacity: imageLoading ? 0 : 1,
      transition: "opacity 0.3s ease",
    };

    return (
      <div style={{ position: "relative", ...style }}>
        {imageLoading && !hasError && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "#f8f9fa",
              borderRadius: "12px 12px 0 0",
            }}
          >
            <DotsLoader size="sm" />
          </Box>
        )}
        <img
          src={imageSrc}
          alt={alt}
          className={className}
          style={imageStyle}
          loading={loading}
          decoding="async"
          onLoad={handleImageLoad}
          onError={handleImageError}
          {...props}
        />
      </div>
    );
  },
);

OptimizedImage.displayName = "OptimizedImage";

export { buildCloudinaryUrl };
export default OptimizedImage;
