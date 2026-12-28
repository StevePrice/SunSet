"use client";

import { useEffect } from "react";
import { useResponseEmailQuestion } from "@/components/response-email-question";

/** "Want an email when someone responds?" (K7) on top of On its way, while it hasn't been answered. */
export function AskAboutEmails() {
  const { afterShare, sheet } = useResponseEmailQuestion();
  useEffect(() => afterShare(), [afterShare]);
  return sheet;
}
