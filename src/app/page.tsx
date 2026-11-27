/* Landing Page for Shrawasti — Premium Doorstep Car Care
   Designed as a modern, clean, visually impressive but exceptionally clean
   front-porch for the Shrawasti platform.

   Brand palette (from shrawasti-pwa theme.ts):
   - Primary: #1A6B3C (dark forest green)
   - Background: #F5F8F5 (green-tinted light grey)
   - Accents from: stitch_home.png, stitch_services.png, etc.

   Fonts: Outfit (display), Inter (body) — both loaded in layout.tsx
*/

import "./page.css";

export const metadata = {
  title: "Shrawasti Car Care - Premium Doorstep Car Cleaning",
  description:
    "Professional car wash and garage services at your doorstep. Book now for convenient, quality car care.",
};

// Keep the page as a Server Component — no "use client" directive.

export default function HomePage() {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="description" content="Professional car wash and garage services at your doorstep" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="use-credentials" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {/* Navigation */}
        <nav className="nav" id="nav">
          <div className="container">
            <a href="#hero" className="nav-logo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6lM7 10L7 14" />
                <path d="M21 6lM17 10L17 14" />
              </svg>
              Shrawasti
            </a>

            <ul className="nav-links" id="navLinks">
              <li><a href="#hero">Home</a></li>
              <li><a href="#values">Values</a></li>
              <li><a href="#features">Features</a></li>
              <li><a href="#cta">Get Started</a></li>
            </ul>

            <a href="#cta" className="nav-cta">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Book Now
            </a>
          </div>
        </nav>

        {/* Mobile menu trigger (inline onclick) */}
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

        {/* Hero Section */}
        <section className="hero" id="hero">
          <div className="container">
            <div className="hero-visual">
              <img
                src="/stitch_home.png"
                alt="Shrawasti car care service at your doorstep"
                width="500"
                height="auto"
                loading="lazy"
              />
            </div>

            <div>
              <h1>Professional Car Care at Your Doorstep</h1>
              <p>
                We bring premium car cleaning and detailing services directly to your
                home or office. Our trained technicians use eco-friendly products and
                advanced equipment to restore your vehicle's shine.
              </p>

              <div className="cta-group">
                <a href="/booking/vehicle" className="primary-cta">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Book Service
                </a>
                <a href="#values" className="secondary-cta">Learn More</a>
              </div>
            </div>
          </div>
        </section>

        {/* Value Proposition Section */}
        <section className="value-section" id="values">
          <div className="container">
            <div className="section-header">
              <h2>Why Choose Shrawasti?</h2>
              <p>
                We're redefining car care with convenience, quality, and transparency.
                Every service is backed by our satisfaction guarantee.
              </p>
            </div>

            <div className="value-grid">
              <div className="value-card">
                <div className="value-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--shra-primary)" }}>
                    <path d="M12 2L2 7l10 5 10-5-10-5z" />
                    <path d="M2 7l10 5" />
                  </svg>
                </div>
                <h3>Convenient & Flexible</h3>
                <p>
                  Schedule service at your convenience. We come to you — at home,
                  office, or wherever you are. No more waiting at crowded car washes.
                </p>
              </div>

              <div className="value-card">
                <div className="value-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--shra-primary)" }}>
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                </div>
                <h3>Premium Quality</h3>
                <p>
                  Eco-friendly products, advanced equipment, and trained technicians
                  deliver showroom-quality results every time.
                </p>
              </div>

              <div className="value-card">
                <div className="value-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--shra-primary)" }}>
                    <path d="M12 2L2 7l10 5 10-5-10-5z" />
                    <ellipse cx="12" cy="12" rx="8" ry="6" fill="none" stroke="currentColor" strokeWidth="1" />
                  </svg>
                </div>
                <h3>Transparent Pricing</h3>
                <p>
                  No hidden fees, no surprise charges. Clear upfront pricing for every
                  service. Get a quote in seconds.
                </p>
              </div>

              <div className="value-card">
                <div className="value-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--shra-primary)" }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <h3>Satisfaction Guaranteed</h3>
                <p>
                  If you're not happy with the results, we'll redo the service at no
                  extra cost. Your satisfaction is our priority.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="features-section" id="features">
          <div className="container">
            <div className="section-header">
              <h2>Our Features</h2>
              <p>
                A smarter way to manage your car care needs, all in one place.
              </p>
            </div>

            <div className="features-grid">
              <div className="feature-card">
                <div className="feature-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--shra-primary)" }}>
                    <rect x="1" y="3" width="15" height="14" rx="2" ry="2" />
                    <line x1="1" y1="10" x2="23" y2="10" />
                  </svg>
                </div>
                <h3>Easy Booking</h3>
                <p>
                  Book your service in just a few taps. Choose your time, location,
                  and service type — done in minutes.
                </p>
              </div>

              <div className="feature-card">
                <div className="feature-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--shra-primary)" }}>
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 4.93 13.91 15.07 13.91" />
                    <line x1="3" y1="6" x2="21" y2="6" />
                  </svg>
                </div>
                <h3>Real-time Tracking</h3>
                <p>
                  Track your technician's location in real-time. Know exactly when
                  they'll arrive and monitor progress throughout the service.
                </p>
              </div>

              <div className="feature-card">
                <div className="feature-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--shra-primary)" }}>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v3c0 6 8 10 8 10z" />
                  </svg>
                </div>
                <h3>Multiple Services</h3>
                <p>
                  From basic washes to full detailing, choose from a range of services
                  tailored to your vehicle's needs.
                </p>
              </div>

              <div className="feature-card">
                <div className="feature-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--shra-primary)" }}>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v3c0 6 8 10 8 10z" />
                  </svg>
                </div>
                <h3>Certified Technicians</h3>
                <p>
                  All our technicians are background-checked, trained, and certified.
                  Your vehicle is in safe hands.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Product Experience Section */}
        <section className="product-section">
          <div className="container">
            <div className="section-header">
              <h2>Our Services</h2>
              <p>
                We offer comprehensive car care solutions for every vehicle type.
              </p>
            </div>

            <div className="product-grid">
              <div className="product-image">
                <img
                  src="/stitch_services.png"
                  alt="Shrawasti car wash service"
                  width="400"
                  height="auto"
                  loading="lazy"
                />
              </div>

              <div className="product-text">
                <h3>Full Range of Services</h3>
                <p>
                  We provide comprehensive car care solutions including exterior washing,
                  interior vacuuming, dashboard polishing, upholstery cleaning, and
                  protective coating applications tailored to your vehicle type.
                </p>

                <ul style={{ margin: "1.5rem 0", paddingLeft: "1.5rem" }}>
                  <li style={{ marginBottom: "0.5rem" }}><strong>Exterior Wash:</strong> Hand wash with eco-friendly products</li>
                  <li style={{ marginBottom: "0.5rem" }}><strong>Interior Cleaning:</strong> Vacuum, wipe, and sanitize</li>
                  <li style={{ marginBottom: "0.5rem" }}><strong>Detailing:</strong> Full polish, wax, and protection</li>
                  <li style={{ marginBottom: "0.50rem" }}><strong>Glass Treatment:</strong> Water-repellent coating</li>
                </ul>

                <a
                  href="#cta"
                  style={{
                    color: "var(--shra-primary)",
                    textDecoration: "none",
                    fontWeight: "600",
                    fontSize: "0.875rem",
                    border: "1px solid var(--shra-primary)",
                    padding: "0.75rem 1.5rem",
                    borderRadius: "4px",
                    display: "inline-block",
                    transition: "all 0.2s ease",
                  }}
                >
                  View All Services
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="cta-section">
          <div className="container">
            <h2>Ready for Premium Car Care?</h2>
            <p>
              Join thousands of satisfied customers who've experienced the convenience
              of doorstep car cleaning. Book your service in just a few clicks.
            </p>

            <div className="cta-group">
              <a href="/booking/vehicle" className="primary-cta">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Book Now
              </a>
              <a href="#values" className="secondary-cta">Learn More</a>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="footer">
          <div className="container">
            <div className="footer-brand">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--shra-primary)", marginRight: "0.5rem" }}>
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 7l10 5 10-5" />
              </svg>
              Shrawasti
            </div>

            <div className="footer-description">
              Professional car care at your doorstep. We bring premium cleaning and
              detailing services directly to your home or office.
            </div>

            <div>
              <h4>Quick Links</h4>
              <ul className="footer-links">
                <li><a href="#hero">Home</a></li>
                <li><a href="#values">Why Shrawasti</a></li>
                <li><a href="#features">Features</a></li>
                <li><a href="#cta">Get Started</a></li>
              </ul>
            </div>

            <div>
              <h4>Services</h4>
              <ul className="footer-links">
                <li><a href="/services">Exterior Wash</a></li>
                <li><a href="/services">Interior Cleaning</a></li>
                <li><a href="/services">Full Detailing</a></li>
                <li><a href="/services">Protective Coating</a></li>
              </ul>
            </div>

            <div>
              <h4>Company</h4>
              <ul className="footer-links">
                <li><a href="/about">About Us</a></li>
                <li><a href="/contact">Contact</a></li>
                <li><a href="/terms">Terms of Service</a></li>
                <li><a href="/privacy">Privacy Policy</a></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            &copy; 2024 Shrawasti Car Care. All rights reserved.
          </div>
        </footer>
      </body>
    </html>
  );
}