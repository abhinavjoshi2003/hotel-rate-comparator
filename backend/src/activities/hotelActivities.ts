
import { fetchSupplierA } from "../suppliers/supplierA.js";
import { fetchSupplierB } from "../suppliers/supplierB.js";
import { HotelSearchRequest } from "../types/hotel.js";

export async function fetchHotelsFromA(
  request: HotelSearchRequest
) {
  console.log("Fetching hotels from Supplier A");
  return fetchSupplierA(request);
}

export async function fetchHotelsFromB(
  request: HotelSearchRequest
) {
  console.log("Fetching hotels from Supplier B");
  return fetchSupplierB(request);
}
