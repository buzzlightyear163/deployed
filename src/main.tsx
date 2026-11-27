import { Buffer } from "buffer";
(window as any).Buffer = (window as any).Buffer || Buffer;

import { StrictMode, Suspense, lazy, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import "@fontsource-variable/funnel-display/wght.css";
import "@fontsource-variable/funnel-sans/wght.css";
import "@fontsource/commit-mono/400.css";
import "@fontsource/commit-mono/600.css";
import "./styles.css";
import { SiteProvider } from "./lib/site";
import { Footer, Header } from "./components/Chrome";
import Home from "./pages/Home";
import { BRAND } from "../shared/brand";

const Launch = lazy(() => import("./pages/Launch"));
const Explore = lazy(() => import("./pages/Explore"));
const CoinPage = lazy(() => import("./pages/Coin"));
const Docs = lazy(() => import("./pages/Docs"));
const Setup = lazy(() => import("./pages/Setup"));

// Page titles
const TITLES: Record<string, string> = {
  "/": `${BRAND.name} · ${BRAND.tagline}`,
  "/launch": `Launch a coin · ${BRAND.name}`,
  "/explore": `Builds · ${BRAND.name}`,
  "/docs": `Docs · ${BRAND.name}`,
  "/setup": `Setup · ${BRAND.name}`,
};

function ScrollTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
    else {
      const el = document.getElementById(hash.slice(1));
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
    if (!pathname.startsWith("/c/")) document.title = TITLES[pathname] ?? `${BRAND.name} · ${BRAND.tagline}`;
  }, [pathname, hash]);
  return null;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <SiteProvider>
        <ScrollTop />
        <Header />
        <Suspense fallback={<main className="page-loading" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/launch" element={<Launch />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/builds" element={<Navigate to="/explore" replace />} />
            <Route path="/c/:mint" element={<CoinPage />} />
            <Route path="/docs" element={<Docs />} />
            <Route path="/setup" element={<Setup />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
        <Footer />
      </SiteProvider>
    </BrowserRouter>
  </StrictMode>,
);
