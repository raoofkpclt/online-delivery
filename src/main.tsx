import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider, useAuth } from "./routes/AuthContext.tsx";
import { CartProvider } from "./routes/client/ Cartcontext.tsx";
import ScrollToTop from "./components/client/ScrollToTop.tsx";
import PushSetup from "./components/client/PushSetup.tsx";
import NotificationSound from "./components/client/NotificationSound.tsx";
import { PageLoader } from "./components/client/Loader.tsx";

/** Shows the branded loader until Firebase has checked who is signed in (every start and refresh). */
function AppGate({ children }: { children: ReactNode }) {
  const { loading } = useAuth();
  return loading ? <PageLoader /> : <>{children}</>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppGate>
          <CartProvider>
            <ScrollToTop />
            {/* registers this phone for push notifications (does nothing on the web) */}
            <PushSetup />
            {/* plays a sound when a new notification arrives while the app is open */}
            <NotificationSound />
            <App />
          </CartProvider>
        </AppGate>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);