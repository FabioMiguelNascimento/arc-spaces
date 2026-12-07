import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { initializeLocale } from "./lib/i18n";
import { MOTION_MS } from "./lib/motion";
import "./styles.css";

document.documentElement.style.setProperty("--motion-duration", `${MOTION_MS}ms`);

void initializeLocale().then(() => {
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
