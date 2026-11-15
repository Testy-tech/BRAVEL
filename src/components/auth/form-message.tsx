import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type FormMessageProps = {
  variant: "error" | "success";
  children: React.ReactNode;
  className?: string;
};

/** Form-level message (e.g. a server error), announced to screen readers. */
export function FormMessage({ variant, children, className }: FormMessageProps) {
  const Icon = variant === "error" ? CircleAlertIcon : CircleCheckIcon;
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-lg border p-3 text-sm",
        variant === "error"
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "border-emerald-200 bg-emerald-50 text-emerald-900",
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
