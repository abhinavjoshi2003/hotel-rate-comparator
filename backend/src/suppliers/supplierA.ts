import { Hotel, HotelSearchRequest } from "../types/hotel.js";

const delay = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchSupplierA(
  request: HotelSearchRequest
): Promise<Hotel[]> {
  // Simulate supplier response delay
  await delay(Number(process.env.SUPPLIER_A_DELAY_MS ?? 1000));

  // Simulate server error
  if (process.env.SUPPLIER_A_FAIL === "true") {
    throw new Error("Supplier A server error");
  }

  // Simulate empty response
  if (process.env.SUPPLIER_A_EMPTY === "true") {
    return [];
  }

  return [
    {
      hotelId: "A101",
      name: `${request.city} Grand Hotel`,
      price: 4500,
      supplier: "Supplier A",
    },
    {
      hotelId: "A102",
      name: `${request.city} Comfort Inn`,
      price: 3200,
      supplier: "Supplier A",
    },
  ];
}
