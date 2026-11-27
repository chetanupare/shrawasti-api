"use client";

import React from "react";

export function MobileNavButton() {
  return (
    <button
      className="mobile-nav-btn"
      aria-label="Open menu"
      onClick={(e) => {
        e.currentTarget.classList.toggle("open");
        const navLinks = document.getElementById("navLinks");
        if (navLinks) {
          navLinks.classList.toggle("open");
        }
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 6h18M3 12h18M3 18h18" />
      </svg>
    </button>
  );
}
