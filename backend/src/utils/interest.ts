export const calculateSimpleInterest = (principal: number, interestRateAnnual: number, tenureDays: number): number => {
  // SI = (P × R × T) / (365 × 100)
  const simpleInterest = (principal * interestRateAnnual * tenureDays) / (365 * 100);
  return simpleInterest;
};

export const calculateTotalPayable = (principal: number, interestRateAnnual: number, tenureDays: number): number => {
  const si = calculateSimpleInterest(principal, interestRateAnnual, tenureDays);
  // Round to nearest 2 decimal places or nearest integer depending on preference.
  // We'll round to 2 decimal places.
  return Math.round((principal + si) * 100) / 100;
};
