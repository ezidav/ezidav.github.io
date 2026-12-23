"use client";

import { useEffect, useRef, useState } from "react";

// Copies the address and says so in text. The status line always keeps its space, so nothing
// around it moves. "Copied" clears after a few seconds; the failure message stays, because it
// is the fallback that lets people copy the address by hand.
export default function CopyEmail({ email }: { email: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
      timer.current = window.setTimeout(() => setStatus("idle"), 5000);
    } catch {
      setStatus("failed");
    }
  };

  return (
    <>
      <button type="button" className="btn" onClick={copy}>
        {status === "copied" ? "Copied" : "Copy email"}
      </button>
      <p className="copy-status" role="status">
        {status === "copied" && `Copied ${email} to your clipboard.`}
        {status === "failed" && `Couldn't copy automatically. The address is ${email}`}
      </p>
    </>
  );
}
