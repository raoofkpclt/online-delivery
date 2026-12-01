import { useState, type FormEvent } from "react";
import {
  addEmailLogin,
  getErrorMessage,
  isValidEmail,
} from "../../service/authService";

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 disabled:bg-slate-50 disabled:text-slate-500 sm:py-2.5 sm:text-sm";
const primaryBtn =
  "w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 active:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/40 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:py-2.5";
const labelCls = "mb-1.5 block text-sm font-medium text-slate-700";

export default function AddEmail({ onDone }: { onDone?: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!isValidEmail(email)) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    setLoading(true);
    try {
      await addEmailLogin(email, password);
      setInfo("Email added. You can now sign in with email and password.");
      onDone?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const pwType = show ? "text" : "password";

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="add-email" className={labelCls}>Email</label>
        <input
          id="add-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor="add-password" className={labelCls}>Password</label>
        <input
          id="add-password"
          type={pwType}
          autoComplete="new-password"
          autoCapitalize="none"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor="add-confirm" className={labelCls}>Confirm password</label>
        <input
          id="add-confirm"
          type={pwType}
          autoComplete="new-password"
          autoCapitalize="none"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Re-enter your password"
          className={inputCls}
        />
      </div>

      <label className="flex w-fit cursor-pointer items-center gap-2 py-1 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={show}
          onChange={() => setShow(!show)}
          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600/40"
        />
        Show passwords
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
          {error}
        </p>
      )}
      {info && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-100">
          {info}
        </p>
      )}

      <button type="submit" disabled={loading} className={primaryBtn}>
        {loading ? "Adding…" : "Add email"}
      </button>
    </form>
  );
}