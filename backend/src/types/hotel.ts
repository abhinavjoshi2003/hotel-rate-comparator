
export interface Hotel {
  hotelId: string;
  name: string;
  price: number;
  supplier: "Supplier A" | "Supplier B";
}

export interface HotelSearchRequest {
  city: string;
  checkIn: string;
  checkOut: string;
}

export interface SupplierResponse {
  hotels: Hotel[];
  supplier: "Supplier A" | "Supplier B";
}

export interface HotelSearchResult {
  hotel: Hotel | null;
  message: string;
}
