
  import { createRoot } from "react-dom/client";
  import App from "./app/App";
  import "./styles/index.css";
  import { ErrorBoundary } from "./app/components/ErrorBoundary";
  import { enforceHttps } from "./app/utils/security";
  import { initAllMonitoring } from "./app/utils/monitoring";

  // Security: Redirect HTTP to HTTPS in production
  enforceHttps();

  // Monitoring: Initialize all monitoring systems before render
  initAllMonitoring();

  createRoot(document.getElementById("root")!).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
  