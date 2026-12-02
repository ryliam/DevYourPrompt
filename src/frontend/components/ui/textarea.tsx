import type { ComponentProps } from "react";
// Adaptation locale du composant Textarea de shadcn/ui (MIT).
export function Textarea({
  className = "",
  ...props
}: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={`w-full resize-y bg-transparent focus-visible:outline-2 ${className}`}
      {...props}
    />
  );
}
