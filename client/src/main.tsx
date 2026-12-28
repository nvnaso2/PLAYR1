import { createRoot } from "react-dom/client";
import App from "./App";
import { initializeAuthToken, restoreQueryCache } from "./lib/queryClient";
import { startApp } from "./lib/app-startup";
import { Capacitor } from "@capacitor/core";
import "./index.css";

if (Capacitor.isNativePlatform()) {
  performance.mark("playr1:startup-start");
}

const root = createRoot(document.getElementById("root")!);
startApp(
  () => root.render(<App />),
  initializeAuthToken,
  restoreQueryCache,
);
