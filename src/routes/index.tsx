import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Luna — Personas, no algoritmos" },
    { name: "description", content: "Entra al muro cronológico de Luna: comunidades, música y publicaciones sin publicidad." },
    { property: "og:title", content: "Luna — Personas, no algoritmos" },
    { property: "og:description", content: "Un espacio para conversar, compartir música y descubrir comunidades." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  beforeLoad: () => {
    throw redirect({ to: "/feed" });
  },
  component: HomeEntry,
});

function HomeEntry() {
  return null;
}