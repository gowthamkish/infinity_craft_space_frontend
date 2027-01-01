import { describe, it, expect } from "vitest";
import { buildCloudinaryUrl, cloudinarySrcSet } from "../cloudinary";
const src="https://res.cloudinary.com/dr6wxx5gi/image/upload/infinity_craft_products/a.jpg";
describe("cloudinary",()=>{
 it("builds sized url",()=>{expect(buildCloudinaryUrl(src,400)).toContain("f_auto,q_auto,w_400,c_limit")});
 it("srcset",()=>{expect(cloudinarySrcSet(src,[240,400])).toContain("240w")});
 it("non-cloudinary unchanged",()=>{expect(buildCloudinaryUrl("https://x/y.jpg",400)).toBe("https://x/y.jpg");expect(cloudinarySrcSet("https://x/y.jpg",[240])).toBeUndefined()});
});
