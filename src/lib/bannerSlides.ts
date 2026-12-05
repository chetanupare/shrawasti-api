export type SlideService = {
  id: string;
  name: string;
  description?: string | null;
  category?: string | null;
  vehicleType?: string | null;
  prices?: Record<string, number> | null;
};

const CAR_BODIES = ["hatchback", "sedan", "suv", "7_seater"];
const BIKE_BODIES = ["scooter", "bike", "sport_bike", "cruiser"];

function inr(amount: number) {
  return `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function amounts(prices: Record<string, number> | null | undefined, keys: string[]) {
  return keys.map((key) => Number(prices?.[key])).filter((amount) => amount > 0);
}

function priceLabel(values: number[]) {
  if (!values.length) return null;
  const lowest = Math.min(...values);
  return values.length > 1 ? `From ${inr(lowest)}` : inr(lowest);
}

function cheapest(services: SlideService[], keys: string[]) {
  const ranked = services
    .map((service) => ({ service, values: amounts(service.prices, keys) }))
    .filter((item) => item.values.length > 0)
    .sort((a, b) => Math.min(...a.values) - Math.min(...b.values));
  const best = ranked[0];
  if (!best) return { serviceId: null, priceLabel: null, amount: null };
  return {
    serviceId: best.service.id,
    priceLabel: priceLabel(best.values),
    amount: Math.min(...best.values),
  };
}

export function bannerSlides(services: SlideService[]) {
  const nonAddOns = services.filter((s) => String(s.category || "").toLowerCase() !== "add_on");
  const isBikeService = (service: SlideService) => {
    const vType = String(service.vehicleType || "").toUpperCase().trim();
    if (vType === "2W") return true;
    if (vType === "4W") return false;
    const text = `${service.category || ""} ${service.name} ${service.description || ""}`.toLowerCase();
    return /bike|2w|scooter|premium wash/.test(text);
  };

  const bikes = nonAddOns.filter(isBikeService);
  const vacuums = services.filter((service) => /vacuum/i.test(service.name));
  const cars = nonAddOns.filter((service) => !isBikeService(service) && !/vacuum/i.test(service.name));

  return [
    { id: "cars", ...cheapest(cars, CAR_BODIES) },
    { id: "bikes", ...cheapest(bikes, BIKE_BODIES) },
    { id: "vacuum", ...cheapest(vacuums, CAR_BODIES) },
  ];
}
