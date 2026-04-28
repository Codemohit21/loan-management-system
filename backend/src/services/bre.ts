import { EmploymentStatus } from '../models/BorrowerProfile';

export interface BREResult {
  passed: boolean;
  reasons: string[];
}

export interface BorrowerData {
  dob: Date;
  monthlySalary: number;
  panNumber: string;
  employmentStatus: EmploymentStatus;
}

export const runBREChecks = (data: BorrowerData): BREResult => {
  const reasons: string[] = [];

  // Age Check (23 - 50)
  const age = calculateAge(new Date(data.dob));
  if (age < 23 || age > 50) {
    reasons.push(`Age must be between 23 and 50. Current age: ${age}`);
  }

  // Salary Check (>= 25000)
  if (data.monthlySalary < 25000) {
    reasons.push('Monthly salary must be at least 25,000');
  }

  // PAN Regex Check
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  if (!panRegex.test(data.panNumber)) {
    reasons.push('Invalid PAN number format');
  }

  // Employment Status
  if (data.employmentStatus === EmploymentStatus.UNEMPLOYED) {
    reasons.push('Unemployed applicants are not eligible');
  }

  return {
    passed: reasons.length === 0,
    reasons,
  };
};

const calculateAge = (dob: Date): number => {
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
};
