import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useStore } from "../store.js";

export function Button({
  children,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) {
  const base =
    "rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed";
  const styles =
    variant === "primary"
      ? "bg-brand text-white hover:brightness-110"
      : "bg-transparent text-brand-ink hover:bg-brand/10 border border-brand/30";
  return (
    <button className={`${base} ${styles}`} {...props}>
      {children}
    </button>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-black/10 bg-white/60 p-5 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5">
      {title && <h2 className="mb-3 font-display text-lg font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-black/60 dark:text-white/60">{label}</span>
      <input
        className="rounded-lg border border-black/15 bg-white px-3 py-2 text-ink outline-none focus:border-brand dark:border-white/15 dark:bg-black/20 dark:text-white"
        {...props}
      />
    </label>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg bg-black/5 px-3 py-2 dark:bg-white/5">
      <div className="text-xs uppercase tracking-wide text-black/50 dark:text-white/50">{label}</div>
      <div className="font-display text-lg font-bold tabular-nums">{value}</div>
    </div>
  );
}

/** Error toast wired to the store; offers dismissal. */
export function Toast() {
  const { error, busy, clearError } = useStore();
  if (busy) {
    return (
      <div className="fixed inset-x-0 bottom-4 mx-auto w-fit rounded-full bg-ink px-4 py-2 text-sm text-white shadow-lg">
        {busy}…
      </div>
    );
  }
  if (!error) return null;
  return (
    <div className="fixed inset-x-0 bottom-4 mx-auto flex w-fit max-w-[90vw] items-center gap-3 rounded-lg bg-danger px-4 py-3 text-sm text-white shadow-lg">
      <span>{error}</span>
      <button onClick={clearError} className="font-bold opacity-80 hover:opacity-100">
        ✕
      </button>
    </div>
  );
}
