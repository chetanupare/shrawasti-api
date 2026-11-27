"use client";

import React, { useState } from "react";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQS_DATA: FaqItem[] = [
  {
    id: "faq-1",
    question: "How does the Shrawasti doorstep car wash and bike cleaning service work?",
    answer:
      "Booking is effortless: open our web app (app.shrawasticare.com), select your vehicle category and model, pick your desired detailing package or custom add-ons, and choose your preferred arrival window. A certified, background-verified technician equipped with professional tools, high-pressure foam cannons, and specialized steam extractors will arrive right at your doorstep on time.",
  },
  {
    id: "faq-2",
    question: "Do I need to supply water or electricity at my home?",
    answer:
      "Our mobile units are engineered with low-moisture eco-friendly foam technology, cordless equipment, and water-conserving sprayers that require minimal to zero utility setup from you. Whether you park in an individual villa, an apartment basement, or open society parking, our technicians carry what they need and leave zero messy water puddles behind.",
  },
  {
    id: "faq-3",
    question: "How quickly can a Shrawasti technician reach my doorstep?",
    answer:
      "We operate dedicated neighborhood hubs for rapid dispatch. Our average doorstep arrival time is within 30 to 45 minutes of booking confirmation. You can also schedule slots up to 7 days in advance to perfectly match your weekly routine.",
  },
  {
    id: "faq-4",
    question: "What chemicals and products do you use on my car's paint and interior?",
    answer:
      "We strictly use pH-neutral, ceramic-safe snow foams, natural carnauba liquid waxes, and hospital-grade biodegradable interior sanitizers. All wiping is performed with plush 450+ GSM scratch-free microfibers to ensure swirl-free, mirror-gloss paint protection every single wash.",
  },
  {
    id: "faq-5",
    question: "Can I book certified garage mechanics for doorstep inspection and servicing?",
    answer:
      "Yes. In addition to premium car washes and bike spas, the Shrawasti platform connects you to certified automotive technicians for periodic doorstep health checks, brake and battery diagnostics, fluid top-ups, and minor mechanical repairs right at your driveway.",
  },
  {
    id: "faq-6",
    question: "What payment methods are supported, and is there a satisfaction guarantee?",
    answer:
      "We support secure digital payments via UPI, Credit/Debit cards, Net Banking, and Pay After Service. Every cleaning is backed by our 100% Satisfaction Guarantee: if you notice any missed spot or are not delighted with the finish, our technician will rectify it on the spot free of charge.",
  },
];

export function FaqAccordion() {
  const [openId, setOpenId] = useState<string | null>("faq-1");

  const toggleFaq = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="faq-accordion-list">
      {FAQS_DATA.map((faq, index) => {
        const isOpen = openId === faq.id;
        return (
          <div
            key={faq.id}
            className={`faq-card ${isOpen ? "faq-card-open" : ""}`}
          >
            <button
              type="button"
              className="faq-question-btn"
              onClick={() => toggleFaq(faq.id)}
              aria-expanded={isOpen}
              aria-controls={`faq-answer-${faq.id}`}
              id={`faq-btn-${faq.id}`}
            >
              <span className="faq-q-number">0{index + 1}</span>
              <span className="faq-q-title">{faq.question}</span>
              <span className="faq-q-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`faq-chevron ${isOpen ? "chevron-open" : ""}`}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </span>
            </button>
            {isOpen && (
              <div
                id={`faq-answer-${faq.id}`}
                role="region"
                aria-labelledby={`faq-btn-${faq.id}`}
                className="faq-answer-container"
              >
                <p className="faq-answer-text">{faq.answer}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
