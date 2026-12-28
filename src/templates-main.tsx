import { StrictMode, useEffect } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import Templates from "./Templates";
import "./store.css";
import "./templates.css";
import "./cinematic.css";
import { mountAnalytics } from "./analytics";
import "./analytics.css";
import { mountStudioContact } from "./studio-contact";
import "./studio-contact.css";

const slug = window.location.pathname.split("/").filter(Boolean)[1] || "";
const root = document.getElementById("template-root")!;

function StorePage() {
  useEffect(() => {
    // The opt-in controls mount in the rendered footer, after hydration.
    mountAnalytics();
    mountStudioContact();
  }, []);
  return <Templates slug={slug} />;
}

const app = <StrictMode><StorePage/></StrictMode>;
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
