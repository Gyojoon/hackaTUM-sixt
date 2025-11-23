import React, { useEffect, useMemo, useState } from "react";
import { useBooking } from "../context/BookingContext";
import { api } from "../services/api";
import { geminiService } from "../services/geminiService";
import { Vehicle, Recommendation } from "../types";

export const VehicleSelectionStep: React.FC = () => {
  const {
    booking,
    customerContext,
    setBooking,
    setSelectedVehicle,
    nextStep,
    prevStep,
  } = useBooking();
  const [recommendations, setRecommendations] = useState<
    Recommendation<Vehicle>[]
  >([]);
  const [loading, setLoading] = useState(true);
  // Filter / sort state
  const [sortBy, setSortBy] = useState<
    "recommended" | "price-asc" | "price-desc" | "seats-desc" | "seats-asc"
  >("recommended");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [selectedFuelTypes, setSelectedFuelTypes] = useState<string[]>([]);
  const [minSeats, setMinSeats] = useState<number>(1);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);

  useEffect(() => {
    const fetchAndRecommend = async () => {
      if (!booking) return;
      const vehicles = await api.getVehicles(booking.id);
      const recs = await geminiService.recommendVehicles(
        customerContext,
        vehicles
      );
      setRecommendations(recs);
      setLoading(false);
    };
    fetchAndRecommend();
  }, [booking, customerContext]);

  // derive available categories & features
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    recommendations.forEach((r) => set.add(r.item.category));
    return Array.from(set);
  }, [recommendations]);

  const availableFeatures = useMemo(() => {
    const set = new Set<string>();
    // Build a set of seat counts present in the recommendations so we can
    // filter out features that just represent seat numbers (e.g. "4" or "4 seats").
    const seatsSet = new Set<number>();
    recommendations.forEach((r) => {
      const s = Number(r.item.seats ?? 0);
      if (!isNaN(s) && s > 0) seatsSet.add(s);
    });

    recommendations.forEach((r) =>
      r.item.features?.forEach((f) => {
        if (!f) return;
        const fNorm = String(f).trim().toLowerCase();

        // If feature starts with a number and that number is a known seat count,
        // skip it (treat as seat info, not a feature).
        const m = fNorm.match(/^(\d+)\b/);
        if (m && seatsSet.has(Number(m[1]))) return;

        set.add(f);
      })
    );

    return Array.from(set);
  }, [recommendations]);

  const availableSeats = useMemo(() => {
    const set = new Set<number>();
    recommendations.forEach((r) => {
      const s = Number(r.item.seats ?? 0);
      if (!isNaN(s) && s > 0) set.add(s);
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [recommendations]);

  const availableFuelTypes = useMemo(() => {
    const set = new Set<string>();
    recommendations.forEach((r) => {
      const f = r.item.fuelType;
      if (f) set.add(f);
    });
    return Array.from(set);
  }, [recommendations]);

  const filteredAndSorted = useMemo(() => {
    let list = recommendations.slice();

    // filter category
    if (selectedCategories.length > 0) {
      list = list.filter((r) => selectedCategories.includes(r.item.category));
    }

    // filter features (all selected features must be present)
    if (selectedFeatures.length > 0) {
      list = list.filter((r) =>
        selectedFeatures.every((f) => r.item.features?.includes(f))
      );
    }

    // filter seats
    if (minSeats && minSeats > 1) {
      list = list.filter((r) => (r.item.seats ?? 0) >= minSeats);
    }

    // filter fuel types (if selected)
    if (selectedFuelTypes.length > 0) {
      list = list.filter((r) =>
        selectedFuelTypes.includes(r.item.fuelType ?? "")
      );
    }

    // filter price (total budget)
    if (maxPrice !== null) {
      const duration = customerContext.duration || 1;
      list = list.filter((r) => r.item.price * duration <= maxPrice!);
    }

    // sort
    switch (sortBy) {
      case "price-asc":
        list.sort((a, b) => a.item.price - b.item.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.item.price - a.item.price);
        break;
      case "seats-asc":
        list.sort((a, b) => (a.item.seats ?? 0) - (b.item.seats ?? 0));
        break;
      case "seats-desc":
        list.sort((a, b) => (b.item.seats ?? 0) - (a.item.seats ?? 0));
        break;
      case "recommended":
      default:
        list.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
        break;
    }

    return list;
  }, [
    recommendations,
    selectedCategories,
    selectedFeatures,
    selectedFuelTypes,
    minSeats,
    maxPrice,
    sortBy,
  ]);

  const handleSelect = async (vehicle: Vehicle) => {
    if (!booking) return;
    await api.assignVehicle(booking.id, vehicle.id);
    // Update local booking price with upgrade cost if any (simplified)
    setBooking({ ...booking, basePrice: booking.basePrice + vehicle.price });
    setSelectedVehicle(vehicle);
    nextStep();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <i className="fa-solid fa-circle-notch fa-spin text-4xl text-sixt-orange mb-4"></i>
        <p className="text-gray-500 font-medium">
          AI is analyzing the fleet for your trip...
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-4">
        <button
          onClick={() => prevStep()}
          className="text-sm text-sixt-black/70 hover:text-sixt-black flex items-center gap-2"
        >
          <i className="fa-solid fa-arrow-left"></i>
          Back
        </button>
      </div>

      <h2 className="text-2xl font-extrabold text-sixt-black mb-6">
        Choose Your Vehicle
      </h2>

      {/* Filters & Sort */}
      <div className="mb-6 p-4 bg-white rounded-2xl shadow-sm border">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Sort</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full border rounded-md px-3 py-2 text-sm"
                >
                  <option value="recommended">Recommended</option>
                  <option value="price-asc">Price: Low → High</option>
                  <option value="price-desc">Price: High → Low</option>
                  <option value="seats-desc">Seats: High → Low</option>
                  <option value="seats-asc">Seats: Low → High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">
                  Min seats
                </label>
                {availableSeats.length > 0 ? (
                  <select
                    value={minSeats}
                    onChange={(e) => setMinSeats(Number(e.target.value))}
                    className="w-full border rounded-md px-3 py-2 text-sm"
                  >
                    <option value={1}>Any</option>
                    {availableSeats.map((s) => (
                      <option key={s} value={s}>
                        {s} seats
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    min={1}
                    value={minSeats}
                    onChange={(e) => setMinSeats(Number(e.target.value || 1))}
                    className="w-full border rounded-md px-3 py-2 text-sm"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">
                  Total budget (€)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="no limit"
                  value={maxPrice ?? ""}
                  onChange={(e) =>
                    setMaxPrice(
                      e.target.value === "" ? null : Number(e.target.value)
                    )
                  }
                  className="w-full border rounded-md px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex-1">
            <div className="mb-2 text-sm font-semibold">Vehicle type</div>
            <div className="flex gap-2 flex-wrap">
              {availableCategories.map((cat) => {
                const checked = selectedCategories.includes(cat);
                return (
                  <label
                    key={cat}
                    className={`text-xs border rounded-full px-3 py-1 cursor-pointer ${
                      checked ? "bg-sixt-orange text-white" : "bg-gray-100"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedCategories((s) =>
                          s.includes(cat)
                            ? s.filter((x) => x !== cat)
                            : [...s, cat]
                        )
                      }
                      className="mr-2 hidden"
                    />
                    {cat}
                  </label>
                );
              })}
            </div>
            {availableFeatures.length > 0 && (
              <>
                <div className="mt-3 mb-2 text-sm font-semibold">Features</div>
                <div className="flex gap-2 flex-wrap">
                  {availableFeatures.map((f) => {
                    const checked = selectedFeatures.includes(f);
                    return (
                      <label
                        key={f}
                        className={`text-xs border rounded-full px-3 py-1 cursor-pointer ${
                          checked ? "bg-sixt-black text-white" : "bg-gray-100"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedFeatures((s) =>
                              s.includes(f)
                                ? s.filter((x) => x !== f)
                                : [...s, f]
                            )
                          }
                          className="mr-2 hidden"
                        />
                        {f}
                      </label>
                    );
                  })}
                </div>
              </>
            )}
            {availableFuelTypes.length > 0 && (
              <>
                <div className="mt-3 mb-2 text-sm font-semibold">Fuel type</div>
                <div className="flex gap-2 flex-wrap">
                  {availableFuelTypes.map((fuel) => {
                    const checked = selectedFuelTypes.includes(fuel);
                    return (
                      <label
                        key={fuel}
                        className={`text-xs border rounded-full px-3 py-1 cursor-pointer ${
                          checked ? "bg-sixt-black text-white" : "bg-gray-100"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedFuelTypes((s) =>
                              s.includes(fuel)
                                ? s.filter((x) => x !== fuel)
                                : [...s, fuel]
                            )
                          }
                          className="mr-2 hidden"
                        />
                        {fuel}
                      </label>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="mt-3 text-right">
          <button
            onClick={() => {
              setSelectedCategories([]);
              setSelectedFeatures([]);
              setSelectedFuelTypes([]);
              setMinSeats(1);
              setMaxPrice(null);
              setSortBy("recommended");
            }}
            className="text-sm text-gray-600 hover:underline"
          >
            Reset filters
          </button>
        </div>
      </div>

      <div className="grid gap-6">
        {filteredAndSorted.map((rec, index) => (
          <div
            key={rec.item.id}
            onClick={() => handleSelect(rec.item)}
            className={`relative bg-white rounded-2xl overflow-hidden transition-all cursor-pointer hover:shadow-xl border-2 group ${
              index === 0
                ? "border-sixt-orange ring-4 ring-orange-50"
                : "border-transparent hover:border-gray-200 shadow-md"
            }`}
          >
            {index === 0 && (
              <div className="absolute top-0 right-0 bg-sixt-orange text-white text-xs font-bold px-3 py-1 rounded-bl-xl z-10">
                <i className="fa-solid fa-star mr-1"></i> TOP PICK
              </div>
            )}

            <div className="flex flex-col sm:flex-row">
              <div className="w-full sm:w-1/2 h-48 sm:h-auto relative overflow-hidden bg-gray-100">
                <img
                  src={rec.item.imageUrl}
                  alt={rec.item.name}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
              </div>

              <div className="p-5 flex flex-col justify-between flex-1">
                <div>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-xl text-sixt-black">
                        {rec.item.name}
                      </h3>
                      <p className="text-sm text-gray-500 mb-2">
                        {rec.item.category}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block font-bold text-lg text-sixt-orange">
                        {rec.item.price > 0
                          ? `+€${rec.item.price}`
                          : "Included"}
                      </span>
                      <span className="text-xs text-gray-400">per day</span>
                    </div>
                  </div>

                  {/* AI Reasoning Bubble */}
                  <div className="bg-orange-50 border border-orange-100 rounded-lg p-2 mb-3 flex gap-2 items-start">
                    <i className="fa-solid fa-robot text-sixt-orange mt-1 text-xs"></i>
                    <p className="text-xs text-gray-700 italic">
                      "{rec.reasoning}"
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs text-gray-600 mb-4">
                    {rec.item.attributes.slice(0, 3).map((attr) => (
                      <span
                        key={attr.key}
                        className="bg-gray-100 px-2 py-1 rounded-md flex items-center gap-1"
                      >
                        {attr.iconUrl && (
                          <img src={attr.iconUrl} className="w-3 h-3" alt="" />
                        )}
                        {attr.value}
                      </span>
                    ))}
                    {rec.item.isNewCar && (
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded-md font-bold">
                        NEW
                      </span>
                    )}
                  </div>
                </div>

                <button className="w-full py-2 bg-sixt-black text-white text-sm font-bold rounded-lg group-hover:bg-sixt-orange transition-colors">
                  Select Vehicle
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
