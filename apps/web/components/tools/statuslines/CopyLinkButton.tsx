"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@repo/shadverse/components/button";

interface CopyLinkButtonProps {
  url: string;
  name: string;
  quiet?: boolean;
}

export function CopyLinkButton({ url, name, quiet }: CopyLinkButtonProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <Button
      type="button"
      variant={quiet ? "ghost" : "outline"}
      size={quiet ? "sm" : "default"}
      onClick={copy}
      aria-label={`Copy the GitHub link of ${name}`}
    >
      {state === "copied" ? <Check /> : <Copy />}
      <span aria-live="polite">
        {state === "copied"
          ? "Copied"
          : state === "failed"
            ? "Could not copy"
            : "Copy link"}
      </span>
    </Button>
  );
}
