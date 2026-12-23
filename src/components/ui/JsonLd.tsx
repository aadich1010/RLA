import { useEffect, useId } from "react";

interface JsonLdProps {
  /** Stable DOM id so React updates existing head scripts in-place without duplicates. */
  id?: string;
  /** Keep the script in document.head on unmount (used for layout-level base schemas). */
  persist?: boolean;
  data: Record<string, unknown>;
}

export function JsonLd({ id, persist = false, data }: JsonLdProps) {
  const reactId = useId();
  const scriptId = id ?? `ld-json-${reactId.replace(/:/g, "")}`;
  const serialized = JSON.stringify(data).replace(/</g, "\\u003c");

  useEffect(() => {
    let script = document.head.querySelector<HTMLScriptElement>(
      `script[type="application/ld+json"]#${CSS.escape(scriptId)}`
    );
    if (!script) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.id = scriptId;
      document.head.appendChild(script);
    }
    script.textContent = serialized;

    return () => {
      if (!persist) {
        script?.remove();
      }
    };
  }, [scriptId, serialized, persist]);

  return null;
}
