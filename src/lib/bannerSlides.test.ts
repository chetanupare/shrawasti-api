import assert from "node:assert/strict";
import test from "node:test";
import { bannerSlides } from "./bannerSlides";

test("the car slide uses car prices and ignores scooter prices", () => {
  const slides = bannerSlides([
    {
      id: "basic",
      name: "Basic Wash",
      category: "wash",
      prices: { scooter: 169, bike: 169, hatchback: 299, sedan: 349, suv: 349 },
    },
    {
      id: "premium",
      name: "Premium Wash",
      description: "Complete bike care",
      category: "wash",
      prices: { scooter: 169, bike: 169, sport_bike: 199 },
    },
    {
      id: "vacuum",
      name: "Interior Vacuum",
      category: "add_on",
      prices: { hatchback: 149, sedan: 149, suv: 149 },
    },
  ]);

  assert.equal(slides.find((slide) => slide.id === "cars")?.priceLabel, "From ₹299");
  assert.equal(slides.find((slide) => slide.id === "cars")?.serviceId, "basic");
  assert.equal(slides.find((slide) => slide.id === "bikes")?.priceLabel, "From ₹169");
  assert.equal(slides.find((slide) => slide.id === "vacuum")?.priceLabel, "From ₹149");
});
