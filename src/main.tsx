import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { initializeLocale } from "./lib/i18n";
import "./styles.css";

void initializeLocale().then(() => {
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
