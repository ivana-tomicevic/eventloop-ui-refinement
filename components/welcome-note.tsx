"use client";
import { useEffect, useState } from "react";
import { takeWelcome } from "./auth";

/** Long enough to read twice; nothing in it is needed later. */
const STAY = 5000;

/**
 * "Welcome, Ana" once, right after sign up, on the page the person was going to. It floats at the
 * bottom and leaves by itself. The status region is always there, so screen readers announce it.
 * Styles: app/onboarding.css (.el-welcome).
 */
export default function WelcomeNote() {
  const [text, setText] = useState("");
  useEffect(() => {
    const welcome = takeWelcome();
    if (welcome) setText(welcome);
  }, []);
  useEffect(() => {
    if (!text) return;
    const timer = setTimeout(() => setText(""), STAY);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <div className="el-welcome" role="status">
      {text && <p>{text}</p>}
    </div>
  );
}
