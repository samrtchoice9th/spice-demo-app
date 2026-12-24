import { expect, it, vi } from "vitest";
import { receiptService } from "@/services/receiptService";
import { buildCustomerStatementPdf } from "@/utils/paymentReceiptPdf";

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));
vi.mock("@/lib/manage-receipt-client", () => ({ invokeManageReceipt: vi.fn() }));

const sale = {
  id: "receipt-001284",
  date: "2026-12-10",
  total_amount: 2100,
  paid_amount: 1900,
  payments: [
    {
      amount: 300,
      payment_method: "bank",
      created_at: "2026-12-11T20:00:00Z",
    },
  ],
};

it("lists sales and payments in Colombo date order without counting later payments twice", () => {
  const { doc, fileName } = buildCustomerStatementPdf("N. Perera", [
    {
      ...sale,
      id: "receipt-001301",
      date: "2026-12-12",
      total_amount: 750,
      paid_amount: 0,
      payments: [],
    },
    sale,
  ]);
  const pdf = doc.output();

  expect(fileName).toBe("customer-statement-n-perera.pdf");
  expect(pdf).toContain("(Period: 10 Dec 2026 - 12 Dec 2026)");
  expect(pdf.indexOf("(INVM-001284)")).toBeLessThan(pdf.indexOf("(INVM-001301)"));
  expect(pdf).toContain("(Cash)");
  expect(pdf).toContain("(Bank transfer)");
  expect(pdf).toContain("(Rs. 1,600.00)");
  expect(pdf).toContain("(Rs. 300.00)");
  expect(pdf).toContain("(Rs. 2,850.00)");
  expect(pdf).toContain("(Rs. 1,900.00)");
});

it("continues across PDF pages and prints the period total once", () => {
  const receipts = Array.from({ length: 80 }, (_, index) => ({
    ...sale,
    id: `receipt-${100000 + index}`,
    paid_amount: 0,
    payments: [],
  }));
  const { doc } = buildCustomerStatementPdf("N. Perera", receipts);
  expect(doc.getNumberOfPages()).toBeGreaterThan(1);
  expect(doc.output().match(/\(Period total\)/g)).toHaveLength(1);
  expect(doc.output()).toContain("(INVM-100079)");
});

it("paginates the customer sales and any overflow of payments on a single receipt", async () => {
  const firstPage = Array.from({ length: 500 }, (_, index) => ({
    ...sale,
    id: `receipt-${index}`,
    payments: index === 0 ? Array.from({ length: 500 }, () => sale.payments[0]!) : [],
  }));
  const salesRange = vi
    .fn()
    .mockResolvedValueOnce({ data: firstPage, error: null })
    .mockResolvedValueOnce({ data: [sale], error: null });
  const paymentsRange = vi.fn().mockResolvedValue({ data: sale.payments, error: null });
  const salesQuery = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    range: salesRange,
  };
  const paymentsQuery = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: paymentsRange,
  };
  from.mockImplementation((table) => (table === "receipts" ? salesQuery : paymentsQuery));

  const receipts = await receiptService.getCustomerStatementReceipts("customer-1");

  expect(salesQuery.eq).toHaveBeenCalledWith("customer_id", "customer-1");
  expect(salesQuery.eq).toHaveBeenCalledWith("type", "sales");
  expect(salesQuery.eq).toHaveBeenCalledWith("payments.payment_type", "in");
  expect(salesRange.mock.calls).toEqual([
    [0, 499],
    [500, 999],
  ]);
  expect(paymentsQuery.eq).toHaveBeenCalledWith("receipt_id", "receipt-0");
  expect(paymentsRange).toHaveBeenCalledWith(500, 999);
  expect(receipts).toHaveLength(501);
  expect(receipts[0]?.payments).toHaveLength(501);
});

it("separates older outstanding bills from the printed sale and excludes later sales", async () => {
  const query = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockResolvedValue({
      data: [
        { id: "old", due_amount: 3000 },
        { id: "printed", due_amount: 5200 },
        { id: "later", due_amount: 900 },
      ],
      error: null,
    }),
  };
  from.mockReturnValue(query);
  expect(await receiptService.getBillBalance("customer", "printed")).toEqual({
    previousDue: 3000, due_amount: 5200,
  });
  expect(query.eq).toHaveBeenCalledWith("customer_id", "customer");
  await expect(receiptService.getBillBalance("customer", "missing")).rejects.toThrow();
});
