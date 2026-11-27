/* Landing Page for Shrawasti — Premium Doorstep Car & Bike Care
   Showcasing the PWA experience at https://app.shrawasticare.com/
   Crafted with real PWA assets, responsive 3D mobile shell mockup, and high-conversion UI.
*/

import "./page.css";
import { MobileNavButton } from "./MobileNavButton";
import { AppPhoneMockup } from "./AppPhoneMockup";

export const metadata = {
  metadataBase: new URL("https://www.shrawasticare.com"),
  title: "Shrawasti Car Care - Premium Doorstep Car & Bike Cleaning",
  description:
    "Professional doorstep car wash, bike care, and garage services. Book instantly on our web app at app.shrawasticare.com with live technician tracking.",
  openGraph: {
    title: "Shrawasti Car Care - Premium Doorstep Car & Bike Cleaning",
    description: "Book showroom-grade doorstep car wash and bike detailing in 60 seconds on app.shrawasticare.com.",
    url: "https://www.shrawasticare.com",
    images: [{ url: "/stitch_home.png", width: 1200, height: 630, alt: "Shrawasti PWA App" }],
  },
};

const VEHICLE_TYPES = [
  {
    id: "hatchback",
    name: "Hatchback",
    example: "Swift, i20, Baleno, Tiago",
    price: "From ₹299",
    img: "/images/icons/hatchback-icon.webp",
  },
  {
    id: "sedan",
    name: "Sedan",
    example: "City, Verna, Ciaz, Slavia",
    price: "From ₹349",
    img: "/images/icons/sedan-icon.webp",
  },
  {
    id: "suv",
    name: "SUV / Compact",
    example: "Creta, Seltos, Brezza, Nexon",
    price: "From ₹399",
    img: "/images/icons/suv-icon.webp",
  },
  {
    id: "7seater",
    name: "7-Seater / Luxury",
    example: "Innova, Ertiga, Scorpio, Safari",
    price: "From ₹449",
    img: "/images/icons/7seater-icon.webp",
  },
  {
    id: "bike",
    name: "Motorcycles",
    example: "Royal Enfield, Pulsar, KTM, Apache",
    price: "From ₹169",
    img: "/images/services/bike-wash.webp",
  },
  {
    id: "scooter",
    name: "Scooters & EV",
    example: "Activa, Jupiter, Access, Ola, Ather",
    price: "From ₹169",
    img: "/images/icons/scooters-icon.webp",
  },
];

const SIGNATURE_PACKAGES = [
  {
    id: "basic-wash",
    title: "Basic Foam Wash",
    tagline: "Quick exterior refresh with high-gloss foam bath",
    price: "₹299",
    period: "onwards",
    time: "35-45 mins",
    img: "/images/services/basic-wash.webp",
    features: [
      "High-pressure snow foam wash",
      "Wheel arches & rim degreasing",
      "Tyre silicon polish dressing",
      "Exterior microfiber towel dry",
      "Windshield & side glass buff",
    ],
    popular: false,
  },
  {
    id: "shine-wash",
    title: "Shine Wash & Liquid Wax",
    tagline: "Enhanced gloss wash with deep protective coat",
    price: "₹449",
    period: "onwards",
    time: "50-60 mins",
    img: "/images/services/shine-wash.webp",
    features: [
      "Everything in Basic Wash",
      "Carnauba spray wax application",
      "Foot mat shampooing & wash",
      "Dashboard & console wipe down",
      "Rain-repellent glass treatment",
    ],
    popular: true,
  },
  {
    id: "premium-care",
    title: "Premium Interior & Exterior Care",
    tagline: "Showroom-grade detailing inside & out at your doorstep",
    price: "₹699",
    period: "onwards",
    time: "75-90 mins",
    img: "/images/services/premium-care.webp",
    features: [
      "Full exterior gloss foam wash",
      "Deep interior vacuum (seats & floor)",
      "Dashboard UV dressing & polish",
      "AC vent bacterial steam sanitize",
      "Boot space vacuum & deodorizing",
    ],
    popular: false,
  },
  {
    id: "bike-wash",
    title: "Superbike & Motorcycle Spa",
    tagline: "Specialized care for cruisers, sports bikes & commuters",
    price: "₹169",
    period: "onwards",
    time: "30-40 mins",
    img: "/images/services/bike-wash.webp",
    features: [
      "pH-neutral foam spray bath",
      "Drive chain degreasing & Motul lube",
      "Engine bay & fin detail wash",
      "Silencer & chrome sparkle buff",
      "Ceramic mist paint seal",
    ],
    popular: false,
  },
];

const ADDONS = [
  {
    title: "Interior Vacuuming",
    desc: "High-power suction for all seats, carpets, and crevices",
    price: "₹149",
    img: "/images/services/addons/interior-vacuum-bg.png",
  },
  {
    title: "Dashboard UV Polish",
    desc: "Restores deep matte finish and guards against sun cracks",
    price: "₹129",
    img: "/images/services/addons/dashboard-cleaning-bg.png",
  },
  {
    title: "Engine Bay Steam Clean",
    desc: "Removes accumulated grease safely without water damage",
    price: "₹249",
    img: "/images/services/addons/engine-bay-cleaning-bg.png",
  },
  {
    title: "Windshield Rain Guard",
    desc: "Hydrophobic water-beading layer for crystal monsoon vision",
    price: "₹149",
    img: "/images/services/addons/windshield-treatment-bg.png",
  },
  {
    title: "Seat Stain Extraction",
    desc: "Fabric shampoo & foam extraction for stubborn coffee/oil spots",
    price: "₹299",
    img: "/images/services/addons/seat-cleaning-bg.png",
  },
  {
    title: "Tyre Ceramic Gloss",
    desc: "Long-lasting deep black satin finish that repels road grime",
    price: "₹99",
    img: "/images/services/addons/tyre-polish-bg.png",
  },
  {
    title: "Pet Hair Deep Removal",
    desc: "Specialized rubber combs & suction to remove embedded pet fur",
    price: "₹199",
    img: "/images/services/addons/pet-hair-removal-bg.png",
  },
  {
    title: "Odor & AC Sanitization",
    desc: "Eliminates mildew, smoke, and air-conditioning bacteria",
    price: "₹179",
    img: "/images/services/addons/odour-treatment-bg.png",
  },
];

const MEMBERSHIPS = [
  {
    name: "Silver Care",
    badge: "/images/badges/silver-badge.png",
    price: "₹499",
    period: "/month",
    description: "Ideal for regular bi-weekly car care without the hassle.",
    perks: [
      "2 Doorstep Foam Washes / Month",
      "1 Free Interior Vacuuming",
      "Priority Arrival Window",
      "10% Discount on All Add-ons",
    ],
    highlight: false,
  },
  {
    name: "Gold Elite",
    badge: "/images/badges/gold-badge.png",
    price: "₹899",
    period: "/month",
    description: "Our most popular plan for car owners who love a gleaming ride.",
    perks: [
      "4 Doorstep Foam Washes / Month",
      "2 Free Carnauba Wax Polishes",
      "1 Deep AC Sanitization / Quarter",
      "Zero Cancellation or Reschedule Fee",
      "15% Discount on Garage Repairs",
    ],
    highlight: true,
  },
  {
    name: "Black Royale",
    badge: "/images/badges/black-badge.png",
    price: "₹1,499",
    period: "/month",
    description: "Ultimate luxury treatment for premium SUVs and luxury sedans.",
    perks: [
      "Unlimited Express Washes / Month",
      "Full Monthly Interior Steam Detail",
      "Dedicated Senior Master Technician",
      "Complimentary Emergency Tyre Check",
      "20% Flat Discount on All Services",
    ],
    highlight: false,
  },
];

export default function HomePage() {
  return (
    <div className="landing-page">
      {/* Navigation */}
      <nav className="nav" id="nav">
        <div className="container nav-inner">
          <a href="#hero" className="nav-logo">
            <div className="nav-logo-icon">
              <img
                src="/images/logo/shrawasti-app-icon.jpg"
                alt="Shrawasti"
                width="34"
                height="34"
                className="nav-logo-img"
              />
            </div>
            <div className="nav-logo-text">
              <span className="brand-name">Shrawasti</span>
              <span className="brand-badge">Doorstep Car Care</span>
            </div>
          </a>

          <ul className="nav-links" id="navLinks">
            <li><a href="#hero">App Showcase</a></li>
            <li><a href="#vehicles">Vehicles</a></li>
            <li><a href="#services">Wash Packages</a></li>
            <li><a href="#addons">Add-ons</a></li>
            <li><a href="#how-it-works">How It Works</a></li>
            <li><a href="#membership">Club</a></li>
          </ul>

          <div className="nav-actions">
            <a
              href="/login"
              className="nav-admin-login-btn"
              title="Sign in to the Admin Desk"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
              <span>Admin Login</span>
            </a>

            <a
              href="https://app.shrawasticare.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="nav-cta-pwa"
            >
              <span className="pwa-dot" />
              <span>Launch PWA</span>
              <span className="nav-arrow">↗</span>
            </a>
          </div>
        </div>
      </nav>

      {/* Mobile menu trigger */}
      <MobileNavButton />

      {/* Hero Section */}
      <section className="hero-section" id="hero">
        <div className="hero-ambient-glow" />
        <div className="container hero-container">
          {/* Left Column: Hero Copy */}
          <div className="hero-content">
            <div className="hero-trust-pill">
              <span className="pill-star">★ 4.9/5 Rating</span>
              <span className="pill-divider">•</span>
              <span>50,000+ Doorstep Cleanings</span>
            </div>

            <h1 className="hero-title">
              Professional Car & Bike Care.{" "}
              <span className="hero-gradient-text">Right At Your Doorstep.</span>
            </h1>

            <p className="hero-description">
              No long queues at dirty garages. Book showroom-grade foam washing,
              interior steam sanitization, and certified garage mechanics right from
              your smartphone in under 60 seconds.
            </p>

            {/* Quick Action Buttons */}
            <div className="hero-cta-group">
              <a
                href="https://app.shrawasticare.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="hero-primary-btn"
              >
                <span className="btn-lightning">⚡</span>
                <span className="btn-label">Launch PWA App</span>
                <span className="btn-domain">app.shrawasticare.com ↗</span>
              </a>

              <a href="#services" className="hero-secondary-btn">
                <span>View Packages</span>
                <span className="arrow-down">↓</span>
              </a>
            </div>

            {/* Quick Price Barometer */}
            <div className="hero-price-ticker">
              <div className="ticker-label">Starting Rates:</div>
              <div className="ticker-chips">
                <span className="ticker-chip">🏍️ Bikes <strong>₹169</strong></span>
                <span className="ticker-chip">🚗 Hatchback <strong>₹299</strong></span>
                <span className="ticker-chip">🚘 Sedan <strong>₹349</strong></span>
                <span className="ticker-chip">🚙 SUV <strong>₹399</strong></span>
              </div>
            </div>

            {/* Trust Badges Bar */}
            <div className="hero-trust-row">
              <div className="trust-item">
                <span className="trust-icon">🌱</span>
                <span>Eco-Friendly Foam Tech</span>
              </div>
              <div className="trust-item">
                <span className="trust-icon">🛡️</span>
                <span>100% Satisfaction Guarantee</span>
              </div>
              <div className="trust-item">
                <span className="trust-icon">⏱️</span>
                <span>30-45 Min Arrival Window</span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive PWA Smartphone Mockup */}
          <div className="hero-mockup-wrapper">
            <div className="mockup-header-callout">
              <span className="callout-live-pill">LIVE PWA PREVIEW</span>
              <span className="callout-hint">Tap tabs to preview screens</span>
            </div>
            <AppPhoneMockup />
          </div>
        </div>
      </section>

      {/* Vehicle Category Strip */}
      <section className="vehicles-section" id="vehicles">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">ALL VEHICLE TYPES COVERED</span>
            <h2>Tailored For Every Ride You Own</h2>
            <p>From daily commuter scooters to luxury 7-seaters, we have specialized kits for every model.</p>
          </div>

          <div className="vehicle-grid">
            {VEHICLE_TYPES.map((v) => (
              <a
                key={v.id}
                href="https://app.shrawasticare.com/booking/vehicle"
                target="_blank"
                rel="noopener noreferrer"
                className="vehicle-card"
              >
                <div className="vehicle-img-wrapper">
                  <img
                    src={v.img}
                    alt={v.name}
                    className="vehicle-img"
                    loading="lazy"
                  />
                </div>
                <div className="vehicle-info">
                  <h3 className="vehicle-name">{v.name}</h3>
                  <p className="vehicle-examples">{v.example}</p>
                  <div className="vehicle-footer">
                    <span className="vehicle-price">{v.price}</span>
                    <span className="vehicle-arrow">Select in App ↗</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Signature Wash Packages */}
      <section className="services-section" id="services">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">DOORSTEP WASH PACKAGES</span>
            <h2>Signature Cleaning & Detailing</h2>
            <p>Eco-friendly high-pressure foam, microfiber detailing, and certified technicians at your doorstep.</p>
          </div>

          <div className="services-grid">
            {SIGNATURE_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className={`service-card ${pkg.popular ? "featured" : ""}`}
              >
                {pkg.popular && <div className="featured-badge">MOST POPULAR</div>}

                <div className="service-img-wrapper">
                  <img
                    src={pkg.img}
                    alt={pkg.title}
                    className="service-img"
                    loading="lazy"
                  />
                  <div className="service-time-pill">
                    <span>⏱ {pkg.time}</span>
                  </div>
                </div>

                <div className="service-card-body">
                  <div className="service-price-row">
                    <div className="service-price">
                      <span className="currency">From</span>
                      <span className="amount">{pkg.price}</span>
                      <span className="period">{pkg.period}</span>
                    </div>
                  </div>

                  <h3 className="service-title">{pkg.title}</h3>
                  <p className="service-tagline">{pkg.tagline}</p>

                  <ul className="service-features-list">
                    {pkg.features.map((feat, i) => (
                      <li key={i}>
                        <span className="check-icon">✓</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <a
                    href="https://app.shrawasticare.com/booking/vehicle"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`service-card-btn ${pkg.popular ? "btn-primary" : "btn-secondary"}`}
                  >
                    <span>Select on Web App</span>
                    <span>↗</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Doorstep Add-on Treatments */}
      <section className="addons-section" id="addons">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">CUSTOMIZE YOUR SERVICE</span>
            <h2>Specialized Doorstep Add-ons</h2>
            <p>Targeted treatments you can add to any wash package with a single tap in the PWA.</p>
          </div>

          <div className="addons-grid">
            {ADDONS.map((addon, index) => (
              <a
                key={index}
                href="https://app.shrawasticare.com/services"
                target="_blank"
                rel="noopener noreferrer"
                className="addon-card"
              >
                <div
                  className="addon-bg-img"
                  style={{ backgroundImage: `url(${addon.img})` }}
                />
                <div className="addon-content">
                  <div className="addon-price-badge">{addon.price}</div>
                  <h3 className="addon-title">{addon.title}</h3>
                  <p className="addon-desc">{addon.desc}</p>
                  <span className="addon-link">Add in app ↗</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works / The PWA Journey */}
      <section className="how-it-works-section" id="how-it-works">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">FAST & FRICTIONLESS</span>
            <h2>How Shrawasti PWA Works</h2>
            <p>No 200MB app store download required. Opens instantly in your browser on any phone.</p>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">01</div>
              <div className="step-icon">📱</div>
              <h3>Open app.shrawasticare.com</h3>
              <p>Load our high-speed Progressive Web App on Chrome, Safari, or Brave. Add it to your home screen with one tap.</p>
            </div>

            <div className="step-card">
              <div className="step-number">02</div>
              <div className="step-icon">🚗</div>
              <h3>Select Vehicle & Location</h3>
              <p>Pick your car or two-wheeler model, select services, and pin your apartment, house, or office parking.</p>
            </div>

            <div className="step-card">
              <div className="step-number">03</div>
              <div className="step-icon">🗓️</div>
              <h3>Choose Arrival Window</h3>
              <p>Pick a guaranteed 2-hour arrival slot that fits your schedule. Morning or evening, we come to you.</p>
            </div>

            <div className="step-card">
              <div className="step-number">04</div>
              <div className="step-icon">✨</div>
              <h3>Track & Enjoy Showroom Shine</h3>
              <p>Monitor your technician's live progress, inspect the spotless finish, and pay securely via UPI, Card, or Cash.</p>
            </div>
          </div>

          <div className="how-cta-box">
            <div className="how-cta-text">
              <h3>Ready to try it right now?</h3>
              <p>Experience the smoothest doorstep car care booking in India.</p>
            </div>
            <a
              href="https://app.shrawasticare.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="how-cta-btn"
            >
              <span>Launch App (app.shrawasticare.com)</span>
              <span>↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* Membership Tiers */}
      <section className="membership-section" id="membership">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">SHRAWASTI CLUB</span>
            <h2>Save More With Monthly Care Plans</h2>
            <p>Keep your car perpetually clean with automated visits, free upgrades, and priority booking windows.</p>
          </div>

          <div className="membership-grid">
            {MEMBERSHIPS.map((plan, index) => (
              <div
                key={index}
                className={`membership-card ${plan.highlight ? "highlighted" : ""}`}
              >
                {plan.highlight && <div className="member-popular-tag">BEST VALUE</div>}

                <div className="member-header">
                  <div className="member-badge-wrapper">
                    <img
                      src={plan.badge}
                      alt={plan.name}
                      className="member-badge-img"
                    />
                  </div>
                  <h3 className="member-name">{plan.name}</h3>
                  <div className="member-price">
                    <span className="price-amount">{plan.price}</span>
                    <span className="price-period">{plan.period}</span>
                  </div>
                  <p className="member-desc">{plan.description}</p>
                </div>

                <div className="member-divider" />

                <ul className="member-perks">
                  {plan.perks.map((perk, i) => (
                    <li key={i}>
                      <span className="perk-check">✓</span>
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>

                <a
                  href="https://app.shrawasticare.com/subscriptions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`member-btn ${plan.highlight ? "btn-emerald" : "btn-outline"}`}
                >
                  View {plan.name} in App ↗
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof / Stats */}
      <section className="stats-section">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-val">50,000+</div>
              <div className="stat-lbl">Vehicles Washed</div>
            </div>
            <div className="stat-card">
              <div className="stat-val">4.9 ★</div>
              <div className="stat-lbl">Customer Rating</div>
            </div>
            <div className="stat-card">
              <div className="stat-val">100%</div>
              <div className="stat-lbl">Satisfaction Guaranteed</div>
            </div>
            <div className="stat-card">
              <div className="stat-val">30-45m</div>
              <div className="stat-lbl">Average Arrival Time</div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="cta-banner-section" id="cta">
        <div className="container">
          <div className="cta-banner-inner">
            <div className="cta-banner-content">
              <h2>Your Car Deserves a Showroom Clean Today</h2>
              <p>
                Open our web app now, select your vehicle, and get a trained technician
                at your doorstep in under an hour.
              </p>
              <div className="cta-btn-group">
                <a
                  href="https://app.shrawasticare.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cta-main-btn"
                >
                  <span className="bolt">⚡</span>
                  <span>Open app.shrawasticare.com</span>
                  <span>↗</span>
                </a>
                <a
                  href="tel:+919876543210"
                  className="cta-call-btn"
                >
                  <span>Need Help? Call Us</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-container">
          <div className="footer-brand-col">
            <div className="footer-logo">
              <img
                src="/images/logo/shrawasti-app-icon.jpg"
                alt="Shrawasti"
                width="36"
                height="36"
                className="footer-logo-img"
              />
              <span className="footer-logo-text">Shrawasti</span>
            </div>
            <p className="footer-about">
              India's premium doorstep car and bike care platform. Bringing professional
              steam washing, detailing, and certified garage mechanics straight to your
              driveway.
            </p>
            <div className="footer-pwa-badge">
              <span className="pwa-indicator" />
              <span>PWA Active at <strong>app.shrawasticare.com</strong></span>
            </div>
          </div>

          <div className="footer-links-col">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="https://app.shrawasticare.com/" target="_blank" rel="noopener noreferrer">Launch Web App</a></li>
              <li><a href="#vehicles">Vehicle Rates</a></li>
              <li><a href="#services">Wash Packages</a></li>
              <li><a href="#addons">Add-on Treatments</a></li>
              <li><a href="#membership">Club Memberships</a></li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h4>Services</h4>
            <ul>
              <li><a href="https://app.shrawasticare.com/services" target="_blank" rel="noopener noreferrer">Exterior Foam Bath</a></li>
              <li><a href="https://app.shrawasticare.com/services" target="_blank" rel="noopener noreferrer">Interior Steam Detailing</a></li>
              <li><a href="https://app.shrawasticare.com/services" target="_blank" rel="noopener noreferrer">Bike & Superbike Spa</a></li>
              <li><a href="https://app.shrawasticare.com/services" target="_blank" rel="noopener noreferrer">Carnauba Liquid Wax</a></li>
              <li><a href="https://app.shrawasticare.com/services" target="_blank" rel="noopener noreferrer">Engine Bay Cleaning</a></li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h4>Portal & Legal</h4>
            <ul>
              <li><a href="/login">Admin Desk Portal</a></li>
              <li><a href="/terms">Terms of Service</a></li>
              <li><a href="/privacy">Privacy Policy</a></li>
              <li><a href="/refund">Refund Policy</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <div className="container footer-bottom-inner">
            <div>&copy; {new Date().getFullYear()} Shrawasti Car Care Pvt Ltd. All rights reserved.</div>
            <div className="footer-secure-tag">🔒 End-to-End SSL Encrypted • Doorstep Service Guarantee</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
