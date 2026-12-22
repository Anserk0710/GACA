import dayjs from "dayjs";

const makassarDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Makassar",
});

const numberFormat = new Intl.NumberFormat("id-ID");
export function formatAmount(value: string) {
  return numberFormat.format(value as Intl.StringNumericLiteral);
}

export function formatCurrency(value: string | null | undefined, currency = "IDR") {
  if (!value) return "—";
  if (!/^[A-Za-z]{3}$/.test(currency))
    return `${formatAmount(value)} (kode mata uang tidak valid)`;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value as Intl.StringNumericLiteral);
}

export function cents(amount: string) {
  const [whole, fraction = ""] = amount.split(".");
  return BigInt(whole + fraction.padEnd(2, "0"));
}

function amount(value: bigint) {
  const digits = value.toString().padStart(3, "0");
  return digits.slice(0, -2) + "." + digits.slice(-2);
}

export function valuation(
  quantity: number,
  unitPrice?: string | null,
  rate?: string | null,
  date?: string | null,
  today = makassarDate.format(new Date()),
) {
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    !unitPrice ||
    !/^\d{1,12}(\.\d{1,2})?$/.test(unitPrice)
  )
    return null;

  const total = cents(unitPrice) * BigInt(quantity);
  const points =
    rate && /^\d{1,3}(\.\d{1,2})?$/.test(rate) && Number(rate) <= 100
      ? Number(cents(rate))
      : 0;
  const start = dayjs(date?.slice(0, 10));
  const anniversary = (year: number) =>
    start.add(year, "year").format("YYYY-MM-DD");
  const years = points ? Math.ceil(10000 / points) : 0;
  // Round accumulated depreciation so the last deduction clears the balance exactly.
  const balance = (year: number) =>
    total -
    (total * BigInt(Math.min(10000, year * points)) + BigInt(5000)) /
      BigInt(10000);
  let elapsed = date
    ? Math.max(0, Number(today.slice(0, 4)) - start.year())
    : 0;
  if (elapsed && anniversary(elapsed) > today) elapsed--;

  return {
    total: amount(total),
    annual: amount(total - balance(1)),
    book: amount(balance(elapsed)),
    schedule: () =>
      Array.from({ length: years }, (_, i) => ({
        date: anniversary(i + 1),
        depreciation: amount(balance(i) - balance(i + 1)),
        book: amount(balance(i + 1)),
      })),
  };
}
