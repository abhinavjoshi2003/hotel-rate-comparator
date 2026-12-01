
import "dotenv/config";

import { NativeConnection, Worker } from "@temporalio/worker";
import { fileURLToPath } from "node:url";
import * as activities from "./activities/hotelActivities.js";

async function runWorker() {
  const address = process.env.TEMPORAL_ADDRESS ?? "localhost:7233";

  const connection = await NativeConnection.connect({
    address,
  });

  // Source execution uses .ts; compiled execution uses .js.
  const workflowFile = import.meta.url.includes("/dist/")
    ? "./workflows/hotelWorkflow.js"
    : "./workflows/hotelWorkflow.ts";

  const worker = await Worker.create({
    connection,
    namespace: "default",
    taskQueue: "hotel-search-queue",
    workflowsPath: fileURLToPath(
      new URL(workflowFile, import.meta.url)
    ),
    activities,
  });

  console.log("Temporal Worker started");
  console.log("Task Queue: hotel-search-queue");

  await worker.run();
}

runWorker().catch((error) => {
  console.error("Worker failed:", error);
  process.exit(1);
});
