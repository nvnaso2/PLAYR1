import { createRoot } from "react-dom/client";
import App from "./App";
import { initializeAuthToken, restoreQueryCache } from "./lib/queryClient";
import "./index.css";

void Promise.all([initializeAuthToken(), restoreQueryCache()])
  .catch((error) => console.error("Could not initialize local app state:", error))
  .finally(() => {
    createRoot(document.getElementById("root")!).render(<App />);
  });
