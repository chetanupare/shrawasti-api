/* Landing Page for Shrawasti — Premium Doorstep Car & Bike Care
   Showcasing the PWA experience at https://app.shrawasticare.com/
   Crafted with real PWA assets, responsive 3D mobile shell mockup, and high-conversion UI.
*/

import type { Metadata } from "next";
import "./page.css";
import { MobileNavButton } from "./MobileNavButton";
import { AppPhoneMockup } from "./AppPhoneMockup";
import { VehicleMarquee } from "./VehicleMarquee";
import { FaqAccordion } from "./FaqAccordion";
import { HeroAurora } from "./HeroAurora";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.shrawasticare.com"),
  title: "Shrawasti Care - #1 Doorstep Car & Bike Wash, Detailing & Mechanics",
  description:
    "India's premier doorstep car wash and bike detailing service. Book showroom-grade eco foam washing, deep interior steam sanitization, and certified garage mechanics at your home in under 30 minutes via our app.",
  keywords: [
    "doorstep car wash",
    "car wash at home",
    "mobile car wash near me",
    "doorstep bike wash",
    "bike detailing at home",
    "interior steam sanitization car",
    "foam car wash service",
    "ceramic coating doorstep",
    "car rubbing polishing home",
    "doorstep car mechanic",
    "waterless eco car wash India",
    "Shrawasti car care",
    "car wash subscription",
    "car cleaning app India",
  ],
  authors: [{ name: "Shrawasti Care", url: "https://www.shrawasticare.com" }],
  creator: "Shrawasti Care",
  publisher: "Shrawasti Care Pvt Ltd",
  alternates: {
    canonical: "https://www.shrawasticare.com",
    languages: {
      "en-IN": "https://www.shrawasticare.com",
    },
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://www.shrawasticare.com",
    siteName: "Shrawasti Care",
    title: "Shrawasti Care - #1 Doorstep Car & Bike Wash, Detailing & Mechanics",
    description:
      "India's premier doorstep car wash and bike detailing platform. Showroom-grade eco foam wash, interior steam sanitization, and certified garage mechanics at your home in under 30 minutes.",
    images: [
      {
        url: "/stitch_home.png",
        width: 1200,
        height: 630,
        alt: "Shrawasti Doorstep Car and Bike Detailing App",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Shrawasti Care - #1 Doorstep Car & Bike Wash, Detailing & Mechanics",
    description:
      "Book showroom-grade doorstep car foam wash, interior steam sanitization, and certified garage mechanics at your home in under 30 minutes.",
    images: ["/stitch_home.png"],
    creator: "@shrawasticare",
    site: "@shrawasticare",
  },
  category: "Automotive",
  other: {
    "geo.region": "IN",
    "geo.placename": "India",
    "application-name": "Shrawasti Care",
    "apple-mobile-web-app-title": "Shrawasti Care",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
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

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["AutoRepair", "AutomotiveBusiness"],
      "@id": "https://www.shrawasticare.com/#organization",
      name: "Shrawasti Car & Bike Care",
      alternateName: ["Shrawasti Care", "Shrawasti Doorstep Detailing"],
      url: "https://www.shrawasticare.com",
      logo: "https://www.shrawasticare.com/images/logo/shrawasti-app-icon.jpg",
      image: "https://www.shrawasticare.com/stitch_home.png",
      description:
        "India's premier on-demand doorstep automotive detailing and mechanic platform. Professional eco foam car wash, interior steam cleaning, superbike detailing, and certified garage mechanics at your home.",
      priceRange: "₹169 - ₹4999",
      currenciesAccepted: "INR",
      paymentAccepted: "Cash, Credit Card, Debit Card, UPI, Net Banking",
      telephone: "+919876543210",
      email: "support@shrawasticare.com",
      address: {
        "@type": "PostalAddress",
        addressCountry: "IN",
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: "19.0760",
        longitude: "72.8777",
      },
      areaServed: [
        { "@type": "Country", name: "India" },
        { "@type": "City", name: "Mumbai" },
        { "@type": "City", name: "Pune" },
        { "@type": "City", name: "Delhi NCR" },
        { "@type": "City", name: "Bengaluru" },
        { "@type": "City", name: "Hyderabad" },
      ],
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
          opens: "07:00",
          closes: "21:00",
        },
      ],
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: "4.9",
        reviewCount: "50840",
        bestRating: "5",
        worstRating: "1",
      },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Doorstep Vehicle Care Services",
        itemListElement: [
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: "Exterior Foam Bath & High-Gloss Rinse",
              description:
                "High-pressure snow foam wash, tyre dressing, glass polish, and streak-free microfiber drying at your doorstep.",
            },
            price: "299",
            priceCurrency: "INR",
          },
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: "Interior Steam Deep Clean & Sanitization",
              description:
                "Full cabin vacuuming, upholstery steam cleaning, AC vent sterilization, and odor elimination.",
            },
            price: "899",
            priceCurrency: "INR",
          },
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: "Signature 360 Full Vehicle Spa",
              description:
                "Complete bumper-to-bumper exterior snow foam, interior deep steam extraction, dashboard UV dress, and tyre dressing.",
            },
            price: "1299",
            priceCurrency: "INR",
          },
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: "Motorcycle & Superbike Spa",
              description:
                "Degreasing chain, wheels, engine fin cleaning, pH-neutral wash, and chain lubrication at home.",
            },
            price: "169",
            priceCurrency: "INR",
          },
        ],
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://www.shrawasticare.com/#website",
      url: "https://www.shrawasticare.com",
      name: "Shrawasti Care",
      description: "Premier Doorstep Car & Bike Care Platform",
      publisher: {
        "@id": "https://www.shrawasticare.com/#organization",
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://www.shrawasticare.com/#breadcrumb",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://www.shrawasticare.com",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Vehicles",
          item: "https://www.shrawasticare.com/#vehicles",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "Services",
          item: "https://www.shrawasticare.com/#services",
        },
        {
          "@type": "ListItem",
          position: 4,
          name: "Club Membership",
          item: "https://www.shrawasticare.com/#membership",
        },
        {
          "@type": "ListItem",
          position: 5,
          name: "FAQ",
          item: "https://www.shrawasticare.com/#faq",
        },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": "https://www.shrawasticare.com/#faq",
      mainEntity: [
        {
          "@type": "Question",
          name: "How does the Shrawasti doorstep car wash and bike cleaning service work?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Booking is effortless: open our app, select your vehicle category and model, pick your desired detailing package or custom add-ons, and choose your preferred arrival window. A certified, background-verified technician equipped with professional tools, high-pressure foam cannons, and specialized steam extractors will arrive right at your doorstep on time.",
          },
        },
        {
          "@type": "Question",
          name: "Do I need to supply water or electricity at my home?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Our mobile units are engineered with low-moisture eco-friendly foam technology, cordless equipment, and water-conserving sprayers that require minimal to zero utility setup from you. Whether you park in an individual villa, an apartment basement, or open society parking, our technicians carry what they need and leave zero messy water puddles behind.",
          },
        },
        {
          "@type": "Question",
          name: "How quickly can a Shrawasti technician reach my doorstep?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "We operate dedicated neighborhood hubs for rapid dispatch. Our average doorstep arrival time is within 30 to 45 minutes of booking confirmation. You can also schedule slots up to 7 days in advance to perfectly match your weekly routine.",
          },
        },
        {
          "@type": "Question",
          name: "What chemicals and products do you use on my car's paint and interior?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "We strictly use pH-neutral, ceramic-safe snow foams, natural carnauba liquid waxes, and hospital-grade biodegradable interior sanitizers. All wiping is performed with plush 450+ GSM scratch-free microfibers to ensure swirl-free, mirror-gloss paint protection every single wash.",
          },
        },
        {
          "@type": "Question",
          name: "Can I book certified garage mechanics for doorstep inspection and servicing?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. In addition to premium car washes and bike spas, the Shrawasti platform connects you to certified automotive technicians for periodic doorstep health checks, brake and battery diagnostics, fluid top-ups, and minor mechanical repairs right at your driveway.",
          },
        },
        {
          "@type": "Question",
          name: "What payment methods are supported, and is there a satisfaction guarantee?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "We support secure digital payments via UPI, Credit/Debit cards, Net Banking, and Pay After Service. Every cleaning is backed by our 100% Satisfaction Guarantee: if you notice any missed spot or are not delighted with the finish, our technician will rectify it on the spot free of charge.",
          },
        },
      ],
    },
  ],
};

export default function HomePage() {
  return (
    <div className="landing-page">
      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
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
            <li><a href="#faq">FAQ</a></li>
            <li className="mobile-only-link"><a href="/login">Admin Login 🔒</a></li>
          </ul>

          <div className="nav-actions">
            <a
              href="/login"
              className="nav-admin-login-btn"
              title="Sign in to the Admin Desk"
              aria-label="Admin Login"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="nav-btn-icon">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
              <span className="nav-btn-text">Admin Login</span>
            </a>

            <a
              href="https://app.shrawasticare.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="nav-cta-pwa"
              title="Launch App"
              aria-label="Launch App"
            >
              <span className="pwa-dot" />
              <span className="nav-btn-text">Launch App</span>
              <span className="nav-arrow">↗</span>
              <span className="nav-mobile-icon">⚡</span>
            </a>

            <MobileNavButton />
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section" id="hero">
        <HeroAurora />
        <div className="hero-ambient-glow" />
        <div className="container hero-container">
          {/* Left Column: Hero Copy */}
          <div className="hero-content">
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
                <span className="btn-label">Launch App</span>
                <span className="btn-domain">↗</span>
              </a>

              <a href="#services" className="hero-secondary-btn">
                <span>View Packages</span>
                <span className="arrow-down">↓</span>
              </a>
            </div>

            {/* App Store & Play Store Download Badges */}
            <div className="hero-store-downloads">
              <div className="hero-store-label-row">
                <span className="hero-store-label">Download App</span>
                <span className="hero-store-tag">iOS & Android</span>
              </div>
              <div className="hero-store-badges">
                {/* Google Play Store Badge */}
                <a
                  href="https://play.google.com/store/apps/details?id=com.shrawasti.carcare"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="store-badge-btn store-badge-play"
                  aria-label="Download on Google Play Store"
                >
                  <svg
                    className="store-badge-icon"
                    viewBox="0 0 24 24"
                    width="24"
                    height="24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M3.609 1.814C3.262 2.184 3 2.76 3 3.535v16.93c0 .775.262 1.351.609 1.721l.09.085 9.537-9.537v-.223L3.7 1.728l-.091.086z"
                      fill="#00D2FF"
                    />
                    <path
                      d="M16.402 15.903l-3.166-3.169v-.223l3.167-3.168.071.04 3.754 2.133c1.072.609 1.072 1.605 0 2.214l-3.754 2.133-.072.04z"
                      fill="#FFCE00"
                    />
                    <path
                      d="M16.474 15.863L13.236 12.6 3.609 22.269c.356.377.954.422 1.637.034l11.228-6.44"
                      fill="#F44336"
                    />
                    <path
                      d="M16.474 8.737L5.246 2.357C4.563 1.969 3.965 2.014 3.609 2.39L13.236 12.06l3.238-3.323z"
                      fill="#00E676"
                    />
                  </svg>
                  <div className="store-badge-text">
                    <span className="store-badge-sub">GET IT ON</span>
                    <span className="store-badge-brand">Google Play</span>
                  </div>
                </a>

                {/* Apple App Store Badge */}
                <a
                  href="https://apps.apple.com/app/shrawasti-car-care/id6738912345"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="store-badge-btn store-badge-apple"
                  aria-label="Download on the App Store"
                >
                  <svg
                    className="store-badge-icon"
                    viewBox="0 0 24 24"
                    width="24"
                    height="24"
                    fill="currentColor"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.63-.76 1.05-1.81.93-2.87-.9.04-2 .6-2.63 1.36-.57.65-1.07 1.72-.94 2.76 1.01.08 2.01-.49 2.64-1.25z" />
                  </svg>
                  <div className="store-badge-text">
                    <span className="store-badge-sub">Download on the</span>
                    <span className="store-badge-brand">App Store</span>
                  </div>
                </a>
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
            <AppPhoneMockup />
          </div>
        </div>
      </section>

      {/* Vehicle Category Strip - Infinite Scrolling Showcase */}
      <section className="vehicles-section" id="vehicles">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">COMPREHENSIVE FLEET SUPPORT • 300+ MODELS</span>
            <h2>Tailored For Every Ride You Own</h2>
            <p>
              From daily commuter scooters to luxury 7-seaters and supercars. Real model photos
              and transparent plan pricing synced with our Supabase catalog.
            </p>
          </div>
        </div>

        {/* Infinite Scrolling Dual-Row Marquee */}
        <VehicleMarquee />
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
            <p>Targeted treatments you can add to any wash package with a single tap in the app.</p>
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

      {/* How it Works / The App Journey */}
      <section className="how-it-works-section" id="how-it-works">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">FAST & FRICTIONLESS</span>
            <h2>How Shrawasti App Works</h2>
            <p>Instant booking in under 60 seconds. Opens effortlessly on any phone.</p>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">01</div>
              <div className="step-icon">📱</div>
              <h3>Open The App</h3>
              <p>Load our high-speed app on any device. Start booking with a single tap.</p>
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
              <span>Launch App</span>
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

      {/* FAQ Section for Top-Tier Google SERP Accordion & Rich Answers */}
      <section className="faq-section" id="faq" aria-labelledby="faq-title">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">COMMON QUESTIONS</span>
            <h2 id="faq-title">Frequently Asked Questions</h2>
            <p className="section-subtitle">
              Learn how our doorstep car wash, eco foam detailing, and certified mechanic visits work.
            </p>
          </div>
          <FaqAccordion />
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="cta-banner-section" id="cta">
        <div className="container">
          <div className="cta-banner-inner">
            <div className="cta-banner-content">
              <h2>Your Car Deserves a Showroom Clean Today</h2>
              <p>
                Open our app now, select your vehicle, and get a trained technician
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
                  <span>Open App</span>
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
              <span>Book Instantly on our <strong>App</strong></span>
            </div>
          </div>

          <div className="footer-links-col">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="https://app.shrawasticare.com/" target="_blank" rel="noopener noreferrer">Launch App</a></li>
              <li><a href="#vehicles">Vehicle Rates</a></li>
              <li><a href="#services">Wash Packages</a></li>
              <li><a href="#addons">Add-on Treatments</a></li>
              <li><a href="#membership">Club Memberships</a></li>
              <li><a href="#faq">Frequently Asked Questions</a></li>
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
