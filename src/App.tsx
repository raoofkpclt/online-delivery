// import { lazy, Suspense, type ReactNode } from "react";
// import { Navigate, Route, Routes } from "react-router-dom";
// import { PageLoader, SectionLoader } from "./components/client/Loader";
// import PushSetup from "./components/client/PushSetup";

// /* ───────── customer pages: loaded up front so the shop opens fast ───────── */
// import Home from "./pages/client/Home";
// import UserLogin from "./pages/client/Login";
// import UserRegister from "./pages/client/Register";
// import UserForgotPassword from "./pages/client/UserForgotPassword";
// import Shop from "./pages/client/Shop";
// import SingleProduct from "./pages/client/SingleProduct";
// import Cart from "./pages/client/Cart";
// import RequireAuth from "./components/client/Requireauth";

// /* ───────── loaded only when opened (keeps the customer app small) ───────── */
// // signed-in customer pages
// const Checkout = lazy(() => import("./pages/client/Checkout"));
// const Profile = lazy(() => import("./pages/client/Profile"));
// const Orders = lazy(() => import("./pages/client/Orders"));
// const Notifications = lazy(() => import("./pages/client/Notifications"));

// // admin pages (these pull in the heavy xlsx / jspdf / html2canvas libraries)
// const AdminLogin = lazy(() => import("./pages/admin/Login"));
// const AdminHome = lazy(() => import("./pages/admin/Home"));
// const Dashboard = lazy(() => import("./components/admin/Dashboard"));
// const UserManagement = lazy(() => import("./components/admin/UserManagement"));
// const ProductManagement = lazy(() => import("./components/admin/ProductManagement"));
// const OrderManagement = lazy(() => import("./components/admin/OrderManagement"));
// const NotificationManagement = lazy(() => import("./components/admin/NotificationManagement"));
// const CouponOffer = lazy(() => import("./components/admin/CouponOffer"));
// const Cms = lazy(() => import("./components/admin/Cms"));
// const Report = lazy(() => import("./components/admin/Report"));

// /** Small spinner inside the admin layout, so the sidebar stays put while a tab loads. */
// const inAdmin = (page: ReactNode) => <Suspense fallback={<SectionLoader />}>{page}</Suspense>;

// function App() {
//   return (
//     // Full-screen branded loader while a lazy page (customer or admin shell) is being fetched
//     <Suspense fallback={<PageLoader />}>
//       {/* registers this phone for push notifications once someone is signed in (does nothing on the web) */}
//       <PushSetup />

//       <Routes>
//         {/* Public: anyone can browse and fill a cart */}
//         <Route path="/" element={<Home />} />
//         <Route path="/shop" element={<Shop />} />
//         <Route path="/product/:id" element={<SingleProduct />} />
//         <Route path="/cart" element={<Cart />} />
//         <Route path="/login" element={<UserLogin />} />
//         <Route path="/register" element={<UserRegister />} />
//         <Route path="/forgot-password" element={<UserForgotPassword />} />

//         {/* Needs a signed-in customer */}
//         <Route element={<RequireAuth />}>
//           <Route path="/checkout" element={<Checkout />} />
//           <Route path="/profile" element={<Profile />} />
//           <Route path="/orders" element={<Orders />} />
//           <Route path="/notifications" element={<Notifications />} />
//         </Route>

//         {/* Admin */}
//         <Route path="/admin/login" element={<AdminLogin />} />
//         <Route path="/admin" element={<AdminHome />}>
//           <Route index element={<Navigate to="dashboard" replace />} />
//           <Route path="dashboard" element={inAdmin(<Dashboard />)} />
//           <Route path="users" element={inAdmin(<UserManagement />)} />
//           <Route path="products" element={inAdmin(<ProductManagement />)} />
//           <Route path="orders" element={inAdmin(<OrderManagement />)} />
//           <Route path="notifications" element={inAdmin(<NotificationManagement />)} />
//           <Route path="coupons" element={inAdmin(<CouponOffer />)} />
//           <Route path="cms" element={inAdmin(<Cms />)} />
//           <Route path="sales" element={inAdmin(<Report />)} />
//         </Route>

//         <Route path="*" element={<Navigate to="/" replace />} />
//       </Routes>
//     </Suspense>
//   );
// }

// export default App;



import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { PageLoader, SectionLoader } from "./components/client/Loader";

/* ───────── customer pages: loaded up front so the shop opens fast ───────── */
import Home from "./pages/client/Home";
import UserLogin from "./pages/client/Login";
import UserRegister from "./pages/client/Register";
import UserForgotPassword from "./pages/client/UserForgotPassword";
import Shop from "./pages/client/Shop";
import SingleProduct from "./pages/client/SingleProduct";
import Cart from "./pages/client/Cart";
import RequireAuth from "./components/client/Requireauth";
import Download from "./pages/client/Download";

/* ───────── loaded only when opened (keeps the customer app small) ───────── */
// signed-in customer pages
const Checkout = lazy(() => import("./pages/client/Checkout"));
const Profile = lazy(() => import("./pages/client/Profile"));
const Orders = lazy(() => import("./pages/client/Orders"));
const Notifications = lazy(() => import("./pages/client/Notifications"));

// admin pages (these pull in the heavy xlsx / jspdf / html2canvas libraries)
const AdminLogin = lazy(() => import("./pages/admin/Login"));
const AdminHome = lazy(() => import("./pages/admin/Home"));
const Dashboard = lazy(() => import("./components/admin/Dashboard"));
const UserManagement = lazy(() => import("./components/admin/UserManagement"));
const ProductManagement = lazy(() => import("./components/admin/ProductManagement"));
const OrderManagement = lazy(() => import("./components/admin/OrderManagement"));
const CouponOffer = lazy(() => import("./components/admin/CouponOffer"));
const Cms = lazy(() => import("./components/admin/Cms"));
const Report = lazy(() => import("./components/admin/Report"));
const NotificationManagement = lazy(() => import("./components/admin/NotificationManagement"));

/** Small spinner inside the admin layout, so the sidebar stays put while a tab loads. */
const inAdmin = (page: ReactNode) => <Suspense fallback={<SectionLoader />}>{page}</Suspense>;

function App() {
  return (
    // Full-screen branded loader while a lazy page (customer or admin shell) is being fetched
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public: anyone can browse and fill a cart */}
        <Route path="/" element={<Home />} />
        <Route path="/download" element={<Download />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<SingleProduct />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/login" element={<UserLogin />} />
        <Route path="/register" element={<UserRegister />} />
        <Route path="/forgot-password" element={<UserForgotPassword />} />

        {/* Needs a signed-in customer */}
        <Route element={<RequireAuth />}>
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/notifications" element={<Notifications />} />
        </Route>

        {/* Admin */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminHome />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={inAdmin(<Dashboard />)} />
          <Route path="users" element={inAdmin(<UserManagement />)} />
          <Route path="products" element={inAdmin(<ProductManagement />)} />
          <Route path="orders" element={inAdmin(<OrderManagement />)} />
          <Route path="coupons" element={inAdmin(<CouponOffer />)} />
          <Route path="cms" element={inAdmin(<Cms />)} />
          <Route path="sales" element={inAdmin(<Report />)} />
          <Route path="notifications" element={inAdmin(<NotificationManagement />)} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;