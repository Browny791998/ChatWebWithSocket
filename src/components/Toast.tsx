"use client";

import React from "react";

type ToastProps = {
  message: string;
  variant?: "join" | "leave";
};

export default function Toast({ message, variant = "join" }: ToastProps) {
  const accent = variant === "join" ? "bg-emerald-400" : "bg-rose-400";
  return (
    <div className="toast-enter glass flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-[var(--text)]">
      <span className={`h-2.5 w-2.5 rounded-full ${accent}`} />
      <span>{message}</span>
    </div>
  );
}
