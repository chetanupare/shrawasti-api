"use client";

import React, { useState, useEffect } from "react";

export function MobileNavButton() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Automatically close mobile menu when a nav link is clicked
    const handleLinkClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("#navLinks a")) {
        setIsOpen(false);
        const nav = document.getElementById("navLinks");
        if (nav) nav.classList.remove("open");
      }
    };

    // Close on escape key
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        const nav = document.getElementById("navLinks");
        if (nav) nav.classList.remove("open");
      }
    };

    document.addEventListener("click", handleLinkClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("click", handleLinkClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const toggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      const navLinks = document.getElementById("navLinks");
      if (navLinks) {
        if (next) {
          navLinks.classList.add("open");
        } else {
          navLinks.classList.remove("open");
        }
      }
      return next;
    });
  };

  return (
    <button
      className={`mobile-nav-btn ${isOpen ? "open" : ""}`}
      aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
      onClick={toggle}
      type="button"
    >
      {isOpen ? (
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="3.5" y1="6" x2="20.5" y2="6" />
          <line x1="3.5" y1="12" x2="20.5" y2="12" />
          <line x1="3.5" y1="18" x2="20.5" y2="18" />
        </svg>
      )}
    </button>
  );
}
