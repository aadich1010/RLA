import type { MetadataRoute } from "next";
import { DEFAULT_FIRM_CONFIG } from "@/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: DEFAULT_FIRM_CONFIG.firmName,
    short_name: "Rehmat Law",
    description: DEFAULT_FIRM_CONFIG.seoDefaultDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#FAF9F6",
    theme_color: "#0A1128",
    icons: [
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
