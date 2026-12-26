/** Projection inputs. The five-year table is computed from these, never typed in. */
export const PRICE = { mid: 3000, large: 40000, supplier: 120 };
export const COST = { mid: 600, large: 9000, supplier: 24 };
export const YEARS = [
  { year: 1, mid: 60, large: 2, supplier: 1000 }, { year: 2, mid: 500, large: 20, supplier: 10000 }, { year: 3, mid: 2000, large: 120, supplier: 40000 },
  { year: 4, mid: 6000, large: 450, supplier: 100000 }, { year: 5, mid: 12000, large: 1000, supplier: 200000 },
];
export function projection() {
  return YEARS.map((y) => {
    const revenue = y.mid * PRICE.mid + y.large * PRICE.large + y.supplier * PRICE.supplier;
    const cost = y.mid * COST.mid + y.large * COST.large + y.supplier * COST.supplier;
    return { ...y, revenue, cost, margin: (revenue - cost) / revenue };
  });
}
export const money = (n: number) => `$${(n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace(/\.?0+$/, '')}M`;
