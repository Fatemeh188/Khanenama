"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { calcLoan, convertDepositRent } from "@/lib/calculators";
import { toEnglishDigits } from "@/lib/format/digits";
import { formatNumber, formatTomanShort } from "@/lib/format/number";

/** عدد از ورودی کاربر (ارقام فارسی و جداکننده مجاز)؛ خالی/نامعتبر ⇒ NaN */
const n = (s: string) => { const t = toEnglishDigits(s).replace(/[,٬\s]/g, ""); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
const M = 1_000_000;

function LoanCalc() {
  const [p, setP] = useState("2000"), [r, setR] = useState("23"), [y, setY] = useState("10");
  const res = calcLoan({ principal: n(p) * M, annualRatePercent: n(r), years: n(y) });
  return (
    <Card className="flex flex-col gap-4 p-5">
      <h2 className="text-lg font-extrabold">محاسبه‌ی قسط وام</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="مبلغ وام (میلیون تومان)" htmlFor="l-p"><Input id="l-p" inputMode="decimal" value={p} onChange={(e) => setP(e.target.value)} /></Field>
        <Field label="نرخ سود سالانه (٪)" htmlFor="l-r"><Input id="l-r" inputMode="decimal" value={r} onChange={(e) => setR(e.target.value)} /></Field>
        <Field label="مدت (سال)" htmlFor="l-y"><Input id="l-y" inputMode="decimal" value={y} onChange={(e) => setY(e.target.value)} /></Field>
      </div>
      {res ? (
        <dl role="status" className="grid gap-2 text-sm sm:grid-cols-3">
          <div><dt className="text-ink-700/80">قسط ماهانه</dt><dd className="text-lg font-extrabold">{formatTomanShort(res.monthlyPayment)}</dd></div>
          <div><dt className="text-ink-700/80">مجموع بازپرداخت</dt><dd className="font-bold">{formatTomanShort(res.totalPayment)}</dd></div>
          <div><dt className="text-ink-700/80">مجموع سود ({formatNumber(res.months, 0)} قسط)</dt><dd className="font-bold">{formatTomanShort(res.totalInterest)}</dd></div>
        </dl>
      ) : <p role="status" className="text-sm text-ink-700/80">مقادیر معتبر وارد کنید (مدت تا ۴۰ سال، نرخ ۰ تا ۱۰۰٪).</p>}
      <p className="text-xs leading-6 text-ink-700/80">محاسبه با فرمول استاندارد اقساط مساوی (مانده‌ی نزولی) است. شرایط واقعی وام (کارمزد، روش محاسبه‌ی سود، سقف و ضامن) را از بانک بپرسید.</p>
    </Card>
  );
}

function RentCalc() {
  const [d, setD] = useState("500"), [rent, setRent] = useState("10"), [nd, setNd] = useState("400"), [rate, setRate] = useState("24");
  const res = convertDepositRent({ deposit: n(d) * M, monthlyRent: n(rent) * M, newDeposit: n(nd) * M, annualRatePercent: n(rate) });
  return (
    <Card className="flex flex-col gap-4 p-5">
      <h2 className="text-lg font-extrabold">تبدیل ودیعه و اجاره</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="ودیعه‌ی فعلی (میلیون)" htmlFor="r-d"><Input id="r-d" inputMode="decimal" value={d} onChange={(e) => setD(e.target.value)} /></Field>
        <Field label="اجاره‌ی ماهانه‌ی فعلی (میلیون)" htmlFor="r-r"><Input id="r-r" inputMode="decimal" value={rent} onChange={(e) => setRent(e.target.value)} /></Field>
        <Field label="ودیعه‌ی مورد نظر (میلیون)" htmlFor="r-n"><Input id="r-n" inputMode="decimal" value={nd} onChange={(e) => setNd(e.target.value)} /></Field>
        <Field label="نرخ تبدیل سالانه (٪)" htmlFor="r-t" hint="نرخ توافقی/بازار"><Input id="r-t" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
      </div>
      {res ? (
        <p role="status" className="text-sm leading-7">اجاره‌ی ماهانه‌ی معادل: <b className="text-lg">{formatTomanShort(res.newRent)}</b> ({res.delta >= 0 ? "افزایش" : "کاهش"} {formatTomanShort(Math.abs(res.delta))} نسبت به اجاره‌ی فعلی)</p>
      ) : <p role="status" className="text-sm text-ink-700/80">مقادیر معتبر وارد کنید. اگر ودیعه‌ی جدید آن‌قدر بالا باشد که اجاره منفی شود، ترکیب ممکن نیست.</p>}
      <p className="text-xs leading-6 text-ink-700/80">فرمول: اجاره‌ی جدید = اجاره + (ودیعه − ودیعه‌ی جدید) × نرخ سالانه ÷ ۱۲. نرخ تبدیل قانونی ثابت ندارد و تقریبی است؛ نتیجه‌ی نهایی حاصل توافق طرفین است.</p>
    </Card>
  );
}

export function Calculators() {
  return <div className="flex flex-col gap-5"><LoanCalc /><RentCalc /></div>;
}
