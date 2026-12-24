"use client";
import { useEffect } from "react";
export function Theme() {
  useEffect(() => {
    document.documentElement.dataset.theme =
      localStorage.getItem("cipherlab-theme") === "dark" ? "dark" : "light";
  }, []);
  return null;
}
