"use client";

import React, { useState } from "react";

type ViewMode = "live" | "screens";
type ScreenKey = "home" | "services" | "garage" | "location" | "bookings";

interface ScreenData {
  id: ScreenKey;
  label: string;
  img: string;
}

const SCREENS: ScreenData[] = [
  { id: "home", label: "Home", img: "/stitch_home.png" },
  { id: "services", label: "Services", img: "/stitch_services.png" },
  { id: "garage", label: "Garage", img: "/stitch_garage.png" },
  { id: "location", label: "Location", img: "/stitch_location.png" },
  { id: "bookings", label: "Tracking", img: "/stitch_bookings.png" },
];

export function AppPhoneMockup() {
  const [viewMode, setViewMode] = useState<ViewMode>("live");
  const [activeScreen, setActiveScreen] = useState<ScreenKey>("home");
  const [iframeKey, setIframeKey] = useState<number>(1);
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(true);

  const currentScreen = SCREENS.find((s) => s.id === activeScreen) || SCREENS[0];

  const handleReloadIframe = () => {
    setIsIframeLoading(true);
    setIframeKey((prev) => prev + 1);
  };

  return (
    <div className="phone-showcase-container">
      {/* View Mode Toggle: Live Interactive Web App vs Screen Tour */}
      <div className="phone-mode-selector">
        <button
          type="button"
          className={`mode-btn ${viewMode === "live" ? "active" : ""}`}
          onClick={() => setViewMode("live")}
        >
          <span className="live-indicator-dot" />
          <span>Live Interactive Web App</span>
        </button>

        <button
          type="button"
          className={`mode-btn ${viewMode === "screens" ? "active" : ""}`}
          onClick={() => setViewMode("screens")}
        >
          <span>App Screens Tour</span>
        </button>
      </div>

      {/* Screen selector pills when in "screens" tour mode */}
      {viewMode === "screens" && (
        <div className="phone-screen-tabs" role="tablist" aria-label="App screen previews">
          {SCREENS.map((screen) => {
            const isActive = screen.id === activeScreen;
            return (
              <button
                key={screen.id}
                role="tab"
                aria-selected={isActive}
                className={`phone-tab-btn ${isActive ? "active" : ""}`}
                onClick={() => setActiveScreen(screen.id)}
              >
                <span className="tab-label">{screen.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Smartphone Hardware Mockup */}
      <div className="phone-shell-wrapper">
        {/* Floating Badges */}
        <div className="floating-badge badge-top-right">
          <div className="badge-pulse-dot" />
          <div>
            <div className="badge-title">Doorstep In 30 Mins</div>
            <div className="badge-subtitle">Certified technician arrives</div>
          </div>
        </div>

        <div className="floating-badge badge-bottom-left">
          <div className="badge-star-icon">★</div>
          <div>
            <div className="badge-title">4.9 / 5 Rating</div>
            <div className="badge-subtitle">Over 50,000+ washes</div>
          </div>
        </div>

        {/* The Realistic Chassis */}
        <div className="phone-chassis">
          {/* Side Hardware Buttons */}
          <div className="phone-btn-vol-up" />
          <div className="phone-btn-vol-down" />
          <div className="phone-btn-power" />

          {/* Screen Frame */}
          <div className="phone-screen-frame">
            {/* Glossy Glare Reflection Overlay */}
            <div className="phone-glare-overlay" />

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

            {/* PWA URL Bar with reload trigger */}
            <div className="phone-url-bar-container">
              <a
                href="https://app.shrawasticare.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="phone-url-bar"
                title="Open app.shrawasticare.com in new tab"
              >
                <span className="url-lock-icon">🔒</span>
                <span className="url-text">app.shrawasticare.com</span>
                <span className="url-arrow">↗</span>
              </a>

              {viewMode === "live" && (
                <button
                  type="button"
                  className="phone-reload-btn"
                  onClick={handleReloadIframe}
                  title="Reload web app in shell"
                  aria-label="Reload web app"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M21 2v6h-6" />
                    <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
                    <path d="M3 22v-6h6" />
                    <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
                  </svg>
                </button>
              )}
            </div>

            {/* Viewport: Actual Live Web Iframe or Screenshot Preview */}
            <div className="phone-screen-viewport">
              {viewMode === "live" ? (
                <div className="live-iframe-wrapper">
                  {isIframeLoading && (
                    <div className="iframe-loading-spinner">
                      <div className="spinner-ring" />
                      <span className="spinner-text">Connecting to Live Web App...</span>
                    </div>
                  )}
                  <iframe
                    key={iframeKey}
                    src="https://app.shrawasticare.com/"
                    title="Shrawasti Live PWA App"
                    className="phone-live-iframe"
                    allow="geolocation; camera"
                    onLoad={() => setIsIframeLoading(false)}
                  />
                </div>
              ) : (
                <img
                  key={currentScreen.id}
                  src={currentScreen.img}
                  alt={`Shrawasti PWA screen - ${currentScreen.label}`}
                  className="phone-screen-img"
                  loading="eager"
                />
              )}
            </div>

            {/* Home Swipe Indicator */}
            <div className="phone-home-indicator" />
          </div>
        </div>

        {/* Live CTA button directly under mockup */}
        <div className="phone-action-footer">
          <a
            href="https://app.shrawasticare.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="phone-live-pwa-btn"
          >
            <span className="btn-icon">⚡</span>
            <span>Open in Fullscreen Browser</span>
            <span className="btn-domain">app.shrawasticare.com ↗</span>
          </a>
          <span className="phone-install-hint">
            {viewMode === "live"
              ? "Interact directly in the phone above or launch in browser"
              : "No app store download required • Installs instantly on iOS & Android"}
          </span>
        </div>
      </div>
    </div>
  );
}
