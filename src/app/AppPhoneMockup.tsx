"use client";

import React, { useState, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

export function AppPhoneMockup() {
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(true);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Motion values for smooth 3D tilt tracking
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Smooth spring physics for fluid non-jittery response
  const springConfig = { damping: 25, stiffness: 220, mass: 0.5 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [10, -10]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), springConfig);

  // Specular light sheen following the cursor
  const glareX = useSpring(useTransform(mouseX, [-0.5, 0.5], ["15%", "85%"]), springConfig);
  const glareY = useSpring(useTransform(mouseY, [-0.5, 0.5], ["15%", "85%"]), springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(xPct);
    mouseY.set(yPct);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div className="phone-showcase-container">
      {/* 3D Perspective Tilt Container */}
      <div
        ref={cardRef}
        className="phone-tilt-perspective-box"
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Animated Emerald Underglow Aura */}
        <div className={`phone-ambient-aura ${isHovered ? "aura-hovered" : ""}`} />

        <motion.div
          className={`phone-shell-wrapper ${!isHovered ? "phone-floating-idle" : ""}`}
          style={{
            rotateX,
            rotateY,
            transformStyle: "preserve-3d",
          }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
        >
          {/* The Realistic Chassis */}
          <div className="phone-chassis">
            {/* Side Hardware Buttons */}
            <div className="phone-btn-vol-up" />
            <div className="phone-btn-vol-down" />
            <div className="phone-btn-power" />

            {/* Screen Frame */}
            <div className="phone-screen-frame">
              {/* Dynamic Specular Glare Reflection Overlay */}
              <motion.div
                className="phone-glare-overlay"
                style={{
                  background: useTransform(
                    [glareX, glareY],
                    ([gx, gy]) =>
                      `radial-gradient(circle at ${gx} ${gy}, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.03) 40%, transparent 65%)`
                  ),
                }}
              />

              {/* iOS Status Bar */}
              <div className="phone-status-bar">
                <span className="phone-status-time">9:41</span>
                {/* Dynamic Island */}
                <div className="phone-dynamic-island">
                  <div className="island-camera" />
                  <div className="island-indicator" />
                </div>
                <div className="phone-status-icons">
                  <svg width="15" height="11" viewBox="0 0 15 11" fill="currentColor">
                    <rect x="0" y="8" width="2.5" height="3" rx="0.5" />
                    <rect x="4" y="6" width="2.5" height="5" rx="0.5" />
                    <rect x="8" y="3" width="2.5" height="8" rx="0.5" />
                    <rect x="12" y="0" width="2.5" height="11" rx="0.5" />
                  </svg>
                  <svg width="14" height="11" viewBox="0 0 14 11" fill="currentColor">
                    <path d="M7 2.5C9.2 2.5 11.2 3.4 12.6 4.9L13.8 3.7C12.1 1.9 9.7 0.8 7 0.8C4.3 0.8 1.9 1.9 0.2 3.7L1.4 4.9C2.8 3.4 4.8 2.5 7 2.5ZM7 6C8.3 6 9.5 6.5 10.4 7.4L11.6 6.2C10.4 5 8.8 4.3 7 4.3C5.2 4.3 3.6 5 2.4 6.2L3.6 7.4C4.5 6.5 5.7 6 7 6ZM7 9.5C7.6 9.5 8 9.9 8 10.5C8 11.1 7.6 11.5 7 11.5C6.4 11.5 6 11.1 6 10.5C6 9.9 6.4 9.5 7 9.5Z" />
                  </svg>
                  <svg width="22" height="11" viewBox="0 0 22 11" fill="currentColor">
                    <rect x="0.5" y="0.5" width="18" height="10" rx="2.5" fill="none" stroke="currentColor" />
                    <rect x="2" y="2" width="14" height="7" rx="1" />
                    <path d="M19.5 3.5C20.3 3.5 21 4.2 21 5V6C21 6.8 20.3 7.5 19.5 7.5V3.5Z" />
                  </svg>
                </div>
              </div>

              {/* Viewport: Actual Live Web Iframe */}
              <div className="phone-screen-viewport">
                <div className="live-iframe-wrapper">
                  {isIframeLoading && (
                    <div className="iframe-loading-spinner">
                      <div className="spinner-ring" />
                      <span className="spinner-text">Connecting to Live Web App...</span>
                    </div>
                  )}
                  <iframe
                    src="https://app.shrawasticare.com/"
                    title="Shrawasti Live PWA App"
                    className="phone-live-iframe"
                    allow="geolocation; camera"
                    onLoad={() => setIsIframeLoading(false)}
                  />
                </div>
              </div>

              {/* Home Swipe Indicator */}
              <div className="phone-home-indicator" />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
