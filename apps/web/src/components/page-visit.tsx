"use client";

import { useEffect, useRef } from "react";

/**
 * Tells the server a public page was viewed, once per page load (app/api/page-visit): where the
 * visitor came from, and which FAQ link brought them (?from=). Shows nothing.
 */
export function PageVisit() {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    void fetch("/api/page-visit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: window.location.pathname, query: window.location.search, referrer: document.referrer }),
      keepalive: true,
    }).catch(() => {});
  }, []);
  return null;
}
