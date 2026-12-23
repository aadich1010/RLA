import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import { App } from "./App";

// Guard against uncaught async rejections exposing raw traces to end users
if (typeof window !== "undefined") {
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    const message =
      reason instanceof Error ? reason.message : "Unhandled asynchronous error";
    console.error("[Global Rejection Guard]", message);
  });
}

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("Root element #root not found in document.");
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
