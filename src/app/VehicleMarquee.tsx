"use client";

import React, { useMemo } from "react";
import { SHOWCASE_VEHICLES, VehicleShowcaseCard } from "@/lib/catalogShowcase";

// Deterministic seeded shuffle to prevent hydration mismatch while ensuring a diverse random mix
function shuffleWithSeed<T>(items: T[], seed: number): T[] {
  const array = [...items];
  let m = array.length;
  let s = seed;
  const random = () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  while (m) {
    const i = Math.floor(random() * m--);
    const temp = array[m];
    array[m] = array[i];
    array[i] = temp;
  }
  return array;
}

export function VehicleMarquee() {
  // Randomly distribute vehicles across two infinite scrolling rows
  const { loopRow1, loopRow2 } = useMemo(() => {
    const shuffled = shuffleWithSeed(SHOWCASE_VEHICLES, 1337);
    const mid = Math.ceil(shuffled.length / 2);
    const row1 = shuffled.slice(0, mid);
    const row2 = shuffled.slice(mid);

    // Duplicate for seamless infinite marquee loop
    return {
      loopRow1: [...row1, ...row1],
      loopRow2: [...row2, ...row2],
    };
  }, []);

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
      </div>
    </div>
  );

  return (
    <div className="vehicle-infinite-section-wrapper">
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
