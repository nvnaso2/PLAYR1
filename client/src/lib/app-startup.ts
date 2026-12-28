export type StartupTask = () => Promise<void>;

export type StartupScheduler = (callback: () => void) => void;

const scheduleAfterFirstPaint: StartupScheduler = (callback) => {
  requestAnimationFrame(() => {
    window.setTimeout(callback, 0);
  });
};

export function startApp(
  renderApp: () => void,
  initializeAuthToken: StartupTask,
  restoreQueryCache: StartupTask,
  schedule: StartupScheduler = scheduleAfterFirstPaint,
): void {
  renderApp();

  // Start credential restoration after rendering but before React effects can
  // issue the initial auth query. Cache parsing waits until after the first paint.
  let authRestoration: Promise<void>;
  try {
    authRestoration = initializeAuthToken();
  } catch (error) {
    console.error("Could not initialize the local sign-in credential:", error);
    authRestoration = Promise.resolve();
  }
  schedule(() => {
    void Promise.all([authRestoration, restoreQueryCache()]).catch((error) => {
      console.error("Could not initialize local app state:", error);
    });
  });
}
