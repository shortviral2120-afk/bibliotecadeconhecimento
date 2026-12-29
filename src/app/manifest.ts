import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Biblioteca de Conhecimento",
    short_name: "Biblioteca",
    lang: "pt-BR",
    id: "/",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f7f9",
    theme_color: "#ffffff",
    icons: [
      { src: "/icones/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icones/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icones/recortavel.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
