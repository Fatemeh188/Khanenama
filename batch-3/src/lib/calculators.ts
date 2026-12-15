/** ماشین‌حساب‌های ملکی (خالص، قابل تست). همه‌ی مبلغ‌ها به تومان. نتیجه‌ها تقریبی‌اند. */

export interface LoanInput { principal: number; annualRatePercent: number; years: number }
export interface LoanResult { monthlyPayment: number; totalPayment: number; totalInterest: number; months: number }

/** قسط ماهانه با فرمول استاندارد مانده‌ی نزولی (اقساط مساوی). روش برخی بانک‌های ایرانی (مثلاً سود ساده/کارمزد) متفاوت است. */
export function calcLoan({ principal, annualRatePercent, years }: LoanInput): LoanResult | null {
  if (![principal, annualRatePercent, years].every(Number.isFinite)) return null;
  if (principal <= 0 || years <= 0 || years > 40 || annualRatePercent < 0 || annualRatePercent > 100) return null;
  const n = Math.round(years * 12);
  const r = annualRatePercent / 100 / 12;
  const payment = r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
  const total = payment * n;
  return { monthlyPayment: Math.round(payment), totalPayment: Math.round(total), totalInterest: Math.round(total - principal), months: n };
}

export interface DepositRentInput { deposit: number; monthlyRent: number; newDeposit: number; annualRatePercent: number }

/**
 * تبدیل ودیعه/اجاره: هر تومان ودیعه‌ای که کم یا زیاد می‌شود، «سود ماهانه»ی معادلش به اجاره اضافه/کم می‌شود.
 *   اجاره‌ی جدید = اجاره + (ودیعه − ودیعه‌ی جدید) × نرخ سالانه ÷ ۱۲
 * نرخ تبدیل قانونی ثابت ندارد؛ کاربر باید نرخ توافقی/بازار را بدهد. اگر اجاره‌ی جدید منفی شود، null (ترکیب شدنی نیست).
 */
export function convertDepositRent({ deposit, monthlyRent, newDeposit, annualRatePercent }: DepositRentInput): { newRent: number; delta: number } | null {
  if (![deposit, monthlyRent, newDeposit, annualRatePercent].every(Number.isFinite)) return null;
  if (deposit < 0 || monthlyRent < 0 || newDeposit < 0 || annualRatePercent <= 0 || annualRatePercent > 100) return null;
  const delta = ((deposit - newDeposit) * annualRatePercent) / 100 / 12;
  const newRent = monthlyRent + delta;
  if (newRent < 0) return null;
  return { newRent: Math.round(newRent), delta: Math.round(delta) };
}
