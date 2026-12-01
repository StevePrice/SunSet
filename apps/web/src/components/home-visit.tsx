"use client";

import { useEffect, useRef } from "react";

/** Tells the server the homepage was viewed, once per page load (app/api/home-visit). Shows nothing. */
export function HomeVisit() {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    void fetch("/api/home-visit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: window.location.search, referrer: document.referrer }),
      keepalive: true,
    }).catch(() => {});
  }, []);
  return null;
}
