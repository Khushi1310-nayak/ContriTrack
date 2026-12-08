import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ContriTrack",
    short_name: "ContriTrack",
    description: "Track team projects, contributions, and academic collaboration.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#12131e",
    theme_color: "#1b1c2b",
    icons: [
      {
        src: "/api/icon?size=192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/api/icon?size=512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
    ],
  };
}
