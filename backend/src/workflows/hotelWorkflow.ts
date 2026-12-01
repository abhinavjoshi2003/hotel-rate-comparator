
import {
  proxyActivities,
  CancellationScope,
  sleep,
} from "@temporalio/workflow";

import type * as activities from "../activities/hotelActivities.js";
import type {
  Hotel,
  HotelSearchRequest,
  HotelSearchResult,
} from "../types/hotel.js";

const {
  fetchHotelsFromA,
  fetchHotelsFromB,
} = proxyActivities<typeof activities>({
  startToCloseTimeout: "5 seconds",
  retry: {
    initialInterval: "500 milliseconds",
    backoffCoefficient: 2,
    maximumInterval: "2 seconds",
    maximumAttempts: 3,
  },
});

type SupplierOutcome =
  | { success: true; hotels: Hotel[] }
  | { success: false; error: string };

async function runSupplier(
  activity: (request: HotelSearchRequest) => Promise<Hotel[]>,
  request: HotelSearchRequest,
  supplierName: string
): Promise<SupplierOutcome> {
  const scope = new CancellationScope();

  const activityPromise = scope
    .run(() => activity(request))
    .then(
      (hotels): SupplierOutcome => ({ success: true, hotels }),
      (error): SupplierOutcome => ({
        success: false,
        error: error instanceof Error ? error.message : String(error),
      })
    );

  const timeoutPromise = sleep("5 seconds").then(
    (): SupplierOutcome => ({
      success: false,
      error: `${supplierName} exceeded 5 seconds`,
    })
  );

  const result = await Promise.race([
    activityPromise,
    timeoutPromise,
  ]);

  if (!result.success && result.error.includes("exceeded 5 seconds")) {
    scope.cancel();
  }

  return result;
}

export async function hotelSearchWorkflow(
  request: HotelSearchRequest
): Promise<HotelSearchResult> {
  const [resultA, resultB] = await Promise.all([
    runSupplier(fetchHotelsFromA, request, "Supplier A"),
    runSupplier(fetchHotelsFromB, request, "Supplier B"),
  ]);

  if (!resultA.success && !resultB.success) {
  return {
    hotel: null,
    message: "Both hotel suppliers failed. Please try again later.",
  };
}

  const hotels: Hotel[] = [
    ...(resultA.success ? resultA.hotels : []),
    ...(resultB.success ? resultB.hotels : []),
  ];

  if (hotels.length === 0) {
    return {
      hotel: null,
      message: "No hotels found",
    };
  }

  // Stable tie-breaking: Supplier A wins equal-price comparisons.
  hotels.sort((a, b) => {
    if (a.price !== b.price) {
      return a.price - b.price;
    }

    if (a.supplier === b.supplier) return 0;

    return a.supplier === "Supplier A" ? -1 : 1;
  });

  return {
    hotel: hotels[0],
    message: "Best hotel rate found successfully",
  };
}
