import { Hotel, HotelSearchRequest } from "../types/hotel.js";

const delay = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchSupplierB(
  request: HotelSearchRequest
): Promise<Hotel[]> {
  await delay(Number(process.env.SUPPLIER_B_DELAY_MS ?? 1500));

  if (process.env.SUPPLIER_B_FAIL === "true") {
    throw new Error("Supplier B server error");
  }

  if (process.env.SUPPLIER_B_EMPTY === "true") {
    return [];
  }

  return [
    {
      hotelId: "B201",
      name: `${request.city} Grand Hotel`,
      price: 4000,
      supplier: "Supplier B",
    },
    {
      hotelId: "B202",
      name: `${request.city} Comfort Inn`,
      price: 3500,
      supplier: "Supplier B",
    },
  ];
}
