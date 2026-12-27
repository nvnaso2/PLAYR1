import { createRoot } from "react-dom/client";
import App from "./App";
import { initializeAuthToken } from "./lib/queryClient";
import "./index.css";

void initializeAuthToken()
  .catch((error) => console.error("Could not initialize sign-in storage:", error))
  .finally(() => {
    createRoot(document.getElementById("root")!).render(<App />);
  });
