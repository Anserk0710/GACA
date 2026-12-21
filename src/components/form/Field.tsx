import type { ReactNode } from "react";
export function Field({
  id,
  label,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span className="error"> *</span>}
      </label>
      {children}
      {error && (
        <span role="alert" className="error" id={id + "-error"}>
          {error}
        </span>
      )}
    </div>
  );
}
