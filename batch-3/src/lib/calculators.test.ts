import { test } from "node:test";
import assert from "node:assert/strict";
import { calcLoan, convertDepositRent } from "./calculators.ts";

test("وام: ۱۰۰ میلیون، ۱۲٪، ۱ سال ⇒ قسط ≈ ۸٬۸۸۴٬۸۸۷", () => {
  const r = calcLoan({ principal: 100_000_000, annualRatePercent: 12, years: 1 })!;
  assert.equal(r.months, 12);
  assert.ok(Math.abs(r.monthlyPayment - 8_884_879) < 5);
  assert.ok(Math.abs(r.totalInterest - (r.totalPayment - 100_000_000)) < 2);
});
test("وام: نرخ صفر ⇒ تقسیم مساوی", () => {
  const r = calcLoan({ principal: 120_000_000, annualRatePercent: 0, years: 2 })!;
  assert.equal(r.monthlyPayment, 5_000_000);
  assert.equal(r.totalInterest, 0);
});
test("وام: ورودی نامعتبر ⇒ null", () => {
  for (const bad of [{ principal: 0, annualRatePercent: 10, years: 1 }, { principal: 1e8, annualRatePercent: -1, years: 1 }, { principal: 1e8, annualRatePercent: 10, years: 0 }, { principal: 1e8, annualRatePercent: 10, years: 41 }, { principal: NaN, annualRatePercent: 10, years: 1 }, { principal: 1e8, annualRatePercent: 101, years: 1 }])
    assert.equal(calcLoan(bad), null);
});
test("ودیعه/اجاره: کم‌کردن ۱۰۰ میلیون ودیعه با نرخ ۲۴٪ ⇒ +۲ میلیون اجاره", () => {
  const r = convertDepositRent({ deposit: 500_000_000, monthlyRent: 10_000_000, newDeposit: 400_000_000, annualRatePercent: 24 })!;
  assert.equal(r.delta, 2_000_000);
  assert.equal(r.newRent, 12_000_000);
});
test("ودیعه/اجاره: افزایش ودیعه اجاره را کم می‌کند؛ منفی شدنی ⇒ null", () => {
  assert.equal(convertDepositRent({ deposit: 100_000_000, monthlyRent: 10_000_000, newDeposit: 200_000_000, annualRatePercent: 24 })!.newRent, 8_000_000);
  assert.equal(convertDepositRent({ deposit: 0, monthlyRent: 1_000_000, newDeposit: 500_000_000, annualRatePercent: 24 }), null);
  assert.equal(convertDepositRent({ deposit: 1, monthlyRent: 1, newDeposit: 1, annualRatePercent: 0 }), null);
});
