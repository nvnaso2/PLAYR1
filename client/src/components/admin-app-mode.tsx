import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { getSafePlayerReturnPath, isAdminRoutePath } from "@/lib/admin-app-mode";

const ADMIN_MODE_KEY = "playr1_admin_app_mode";
const PLAYER_RETURN_TO_KEY = "playr1_admin_player_return_to";
const AdminAppModeContext = createContext<{
  isAdminMode: boolean;
  enterAdminMode: (playerPath?: string) => void;
  exitAdminMode: () => string;
} | null>(null);

function getStoredReturnPath() {
  if (typeof window === "undefined") return null;
  try {
    const value = window.sessionStorage.getItem(PLAYER_RETURN_TO_KEY);
    return value && getSafePlayerReturnPath(value) === value ? value : null;
  } catch {
    return null;
  }
}

export function AdminAppModeProvider({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [isAdminMode, setIsAdminMode] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.sessionStorage.getItem(ADMIN_MODE_KEY) === "true" || isAdminRoutePath(window.location.pathname);
    } catch {
      return isAdminRoutePath(window.location.pathname);
    }
  });
  const [playerReturnPath, setPlayerReturnPath] = useState<string | null>(getStoredReturnPath);

  useEffect(() => {
    if (isAdminMode || isAdminRoutePath(location.split("?")[0])) return;
    if (location === "/auth" || location === "/app-setup") return;
    setPlayerReturnPath(location);
    try {
      window.sessionStorage.setItem(PLAYER_RETURN_TO_KEY, location);
    } catch {
      // Mode switching still works when session storage is unavailable.
    }
  }, [isAdminMode, location]);

  const value = useMemo(() => ({
    isAdminMode,
    enterAdminMode: (playerPath?: string) => {
      const currentPath = playerPath ?? location;
      if (!isAdminRoutePath(currentPath.split("?")[0])) {
        const safeReturnPath = getSafePlayerReturnPath(currentPath);
        setPlayerReturnPath(safeReturnPath);
        try {
          window.sessionStorage.setItem(PLAYER_RETURN_TO_KEY, safeReturnPath);
        } catch {
          // Mode switching still works when session storage is unavailable.
        }
      }
      setIsAdminMode(true);
      try {
        window.sessionStorage.setItem(ADMIN_MODE_KEY, "true");
      } catch {
        // The in-memory mode remains usable for the current session.
      }
    },
    exitAdminMode: () => {
      const returnPath = getSafePlayerReturnPath(playerReturnPath ?? getStoredReturnPath());
      setIsAdminMode(false);
      try {
        window.sessionStorage.removeItem(ADMIN_MODE_KEY);
        window.sessionStorage.removeItem(PLAYER_RETURN_TO_KEY);
      } catch {
        // The in-memory mode remains usable for the current session.
      }
      setPlayerReturnPath(null);
      return returnPath;
    },
  }), [isAdminMode, location, playerReturnPath]);

  return <AdminAppModeContext.Provider value={value}>{children}</AdminAppModeContext.Provider>;
}

export function useAdminAppMode() {
  const context = useContext(AdminAppModeContext);
  if (!context) throw new Error("useAdminAppMode must be used within AdminAppModeProvider");
  return context;
}
