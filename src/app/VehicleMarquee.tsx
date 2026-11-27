"use client";

import React, { useState } from "react";
import { SHOWCASE_VEHICLES, VehicleShowcaseCard } from "@/lib/catalogShowcase";

export function VehicleMarquee() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = [
    { id: "all", label: "All Vehicles (300+ Models)" },
    { id: "suv", label: "SUVs & 7-Seaters" },
    { id: "sedan", label: "Sedans" },
    { id: "hatchback", label: "Hatchbacks" },
    { id: "bike", label: "Bikes & Scooters" },
    { id: "coupe", label: "Luxury & Coupes" },
  ];

  const filteredVehicles = SHOWCASE_VEHICLES.filter((v) => {
    if (selectedCategory === "all") return true;
    if (selectedCategory === "suv") {
      const bt = v.bodyType.toLowerCase();
      return bt.includes("suv") || bt.includes("7") || bt.includes("mpv") || bt.includes("crossover");
    }
    if (selectedCategory === "sedan") {
      const bt = v.bodyType.toLowerCase();
      return bt.includes("sedan") || bt.includes("liftback");
    }
    if (selectedCategory === "hatchback") {
      return v.bodyType.toLowerCase().includes("hatch");
    }
    if (selectedCategory === "bike") {
      return v.category.toLowerCase() === "bike" || v.bodyType.toLowerCase().includes("bike") || v.bodyType.toLowerCase().includes("scooter") || v.bodyType.toLowerCase().includes("cruiser");
    }
    if (selectedCategory === "coupe") {
      const bt = v.bodyType.toLowerCase();
      return bt.includes("coupe") || bt.includes("convertible") || bt.includes("roadster");
    }
    return true;
  });

  // Split into 2 rows for opposite scrolling directions
  const mid = Math.ceil(filteredVehicles.length / 2);
  const row1 = filteredVehicles.slice(0, mid);
  const row2 = filteredVehicles.slice(mid);

  // Fallback if filtered list is small
  const displayRow1 = row1.length > 0 ? row1 : SHOWCASE_VEHICLES.slice(0, 18);
  const displayRow2 = row2.length > 0 ? row2 : SHOWCASE_VEHICLES.slice(18, 36);

  // Duplicate for seamless infinite loop
  const loopRow1 = [...displayRow1, ...displayRow1];
  const loopRow2 = [...displayRow2, ...displayRow2];

  const renderCard = (vehicle: VehicleShowcaseCard, keyPrefix: string) => (
    <div key={`${keyPrefix}-${vehicle.id}`} className="marquee-vehicle-card">
      {/* Glow spotlight behind the car */}
      <div className="card-spotlight-glow" />

      {/* Card Header: Brand + Body Type */}
      <div className="card-header-row">
        <div className="brand-badge-box">
          {vehicle.brandIcon ? (
            <img
              src={vehicle.brandIcon}
              alt={vehicle.brand}
              className="brand-mini-icon"
              loading="lazy"
              onError={(e) => {
                // If brand icon fails to load, hide image
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <span className="brand-initial">{vehicle.brand.charAt(0)}</span>
          )}
          <span className="brand-text-label">{vehicle.brand}</span>
        </div>

        <span className="body-type-pill">{vehicle.bodyType}</span>
      </div>

      {/* Vehicle Model Photo */}
      <div className="car-photo-viewport">
        <img
          src={vehicle.image}
          alt={`${vehicle.brand} ${vehicle.model}`}
          className="car-model-photo"
          loading="lazy"
        />
      </div>

      {/* Car Model & Pricing Details from Supabase */}
      <div className="car-details-box">
        <div className="car-title-row">
          <h4 className="car-model-name">{vehicle.brand} {vehicle.model}</h4>
          <span className="car-starting-price">{vehicle.startingPrice}</span>
        </div>

        {/* Pricing Tiers breakdown pill */}
        <div className="pricing-plans-strip">
          {vehicle.plans.map((p, idx) => (
            <div key={idx} className="plan-chip">
              <span className="plan-chip-name">{p.name}</span>
              <strong className="plan-chip-price">{p.price}</strong>
            </div>
          ))}
        </div>

        {/* CTA link to PWA */}
        <a
          href="https://app.shrawasticare.com/booking/vehicle"
          target="_blank"
          rel="noopener noreferrer"
          className="car-select-btn"
        >
          <span>Select in App</span>
          <span className="arrow-icon">↗</span>
        </a>
      </div>
    </div>
  );

  return (
    <div className="vehicle-infinite-section-wrapper">
      {/* Category filter pills */}
      <div className="category-filter-bar">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`filter-pill-btn ${selectedCategory === cat.id ? "active" : ""}`}
            onClick={() => setSelectedCategory(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Infinite Marquee Viewport with Edge Fade Masks */}
      <div className="marquee-viewport-container">
        {/* Left & Right Edge Fades */}
        <div className="marquee-fade-left" />
        <div className="marquee-fade-right" />

        {/* Row 1: Scrolling Left */}
        <div className="marquee-track-row track-left">
          <div className="marquee-inner-track">
            {loopRow1.map((v, i) => renderCard(v, `r1-${i}`))}
          </div>
        </div>

        {/* Row 2: Scrolling Right */}
        <div className="marquee-track-row track-right">
          <div className="marquee-inner-track reverse">
            {loopRow2.map((v, i) => renderCard(v, `r2-${i}`))}
          </div>
        </div>
      </div>

      {/* Bottom fleet count indicator */}
      <div className="marquee-footer-info">
        <span className="pulse-fleet-dot" />
        <span>Live Catalog synced with <strong>Supabase</strong> • Over 300+ models supported with doorstep water-saving wash</span>
      </div>
    </div>
  );
}
