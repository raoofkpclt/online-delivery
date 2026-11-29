import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** Shared shell for the customer login / register / forgot-password pages. */
export default function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-6 py-12">
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full bg-teal-400/15 blur-3xl" />

      <div className="relative w-full max-w-md">
        {/* brand logo (already contains the name "Rahath") */}
        <div className="mb-8 flex justify-center">
          <Link
            to="/"
            aria-label="Rahath home"
            className="rounded-2xl shadow-lg shadow-emerald-600/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
          >
            <img
              src="/icons/logo-badge.png"
              alt="Rahath"
              width={160}
              height={80}
              className="h-20 w-auto rounded-2xl"
            />
          </Link>
        </div>

        <div className="relative rounded-3xl bg-white p-8 shadow-xl shadow-slate-200/60 ring-1 ring-slate-200 sm:p-10">
          {/* close (X): goes to the home page. Shows on every page that uses this layout. */}
          <Link
            to="/"
            aria-label="Close and go to home page"
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 sm:right-4 sm:top-4"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </Link>

          {/* pr-8 keeps long titles from running under the X */}
          <h2 className="pr-8 text-2xl font-semibold tracking-tight text-slate-900">
            {title}
          </h2>
          <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
          {children}
        </div>

        {footer && (
          <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
        )}
      </div>

      {/* Invisible reCAPTCHA used by Firebase phone auth. Must stay in the DOM. */}
      <div id="recaptcha-container" />
    </div>
  );
}