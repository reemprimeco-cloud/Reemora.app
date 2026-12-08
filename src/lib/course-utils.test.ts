import { describe, expect, it } from "vitest";
import { cohortEnded, computeOrderTotal, effectivePrice } from "./course-utils";

describe("effectivePrice", () => {
  it("uses the course price when there is no discount", () => {
    expect(effectivePrice(50, null)).toEqual({ price: 50, original: null, percentOff: 0 });
    expect(effectivePrice(50, { discount_price: null })).toEqual({ price: 50, original: null, percentOff: 0 });
  });

  it("applies a lower discount price and reports the percentage", () => {
    expect(effectivePrice(100, { discount_price: 75 })).toEqual({ price: 75, original: 100, percentOff: 25 });
  });

  it("ignores a discount that is not lower than the course price", () => {
    expect(effectivePrice(100, { discount_price: 100 }).original).toBeNull();
    expect(effectivePrice(100, { discount_price: 120 }).price).toBe(100);
  });

  it("allows a free cohort price and feeds the order total", () => {
    expect(effectivePrice(100, { discount_price: 0 }).percentOff).toBe(100);
    expect(computeOrderTotal(effectivePrice(100, { discount_price: 80 }).price, 2).total).toBe(152);
  });
});

describe("cohortEnded", () => {
  it("is true only for completed or cancelled runs", () => {
    expect(cohortEnded({ status: "completed" })).toBe(true);
    expect(cohortEnded({ status: "cancelled" })).toBe(true);
    expect(cohortEnded({ status: "upcoming" })).toBe(false);
    expect(cohortEnded({ status: "ongoing" })).toBe(false);
    expect(cohortEnded(null)).toBe(false);
  });
});
