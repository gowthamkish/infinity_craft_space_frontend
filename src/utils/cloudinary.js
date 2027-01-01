/** Cloudinary URL transform (kept MUI-free so home/listing can import it
 *  without pulling MUI into their chunks). */
export function buildCloudinaryUrl(src, width) {
  if (!src || typeof src !== "string") return src;
  const cloudinaryPattern = /^(https?:\/\/(?:res\.)?cloudinary\.com\/[^/]+\/image\/upload\/)/;
  const match = src.match(cloudinaryPattern);
  if (!match) return src;
  const baseUrl = match[1];
  const remainder = src.slice(baseUrl.length);
  const withoutExistingTransforms = remainder.replace(/^[^/]+\//, (seg) =>
    /^[a-z_,0-9]+$/.test(seg.split("/")[0]) ? "" : seg,
  );
  const transforms = ["f_auto", "q_auto", width ? `w_${width},c_limit` : null].filter(Boolean).join(",");
  return `${baseUrl}${transforms}/${withoutExistingTransforms}`;
}
export function cloudinarySrcSet(src, widths) {
  if (!src || typeof src !== "string" || !src.includes("cloudinary.com")) return undefined;
  return widths.map((w) => `${buildCloudinaryUrl(src, w)} ${w}w`).join(", ");
}
