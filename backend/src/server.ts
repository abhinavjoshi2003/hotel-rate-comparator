
import "dotenv/config";

import express from "express";
import cors from "cors";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { Connection, Client } from "@temporalio/client";

import { hotelSearchWorkflow } from "./workflows/hotelWorkflow.js";
import { fetchSupplierA } from "./suppliers/supplierA.js";
import { fetchSupplierB } from "./suppliers/supplierB.js";
import type { HotelSearchRequest } from "./types/hotel.js";

const app = express();

app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT ?? 5000);
const TASK_QUEUE = "hotel-search-queue";

const searchSchema = z.object({
  city: z.string().trim().min(1, "City is required"),
  checkIn: z.string().date(),
  checkOut: z.string().date(),
}).refine(
  (data) => data.checkOut > data.checkIn,
  {
    message: "Check-out must be after check-in",
    path: ["checkOut"],
  }
);

async function startServer() {
  const connection = await Connection.connect({
    address: process.env.TEMPORAL_ADDRESS ?? "localhost:7233",
  });

  const client = new Client({
    connection,
    namespace: "default",
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "OK" });
  });

  // Mock Supplier A endpoint
  app.post("/supplierA/hotels", async (req, res) => {
    try {
      const request = searchSchema.parse(req.body);
      const hotels = await fetchSupplierA(request);

      res.json({ supplier: "Supplier A", hotels });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Supplier A failed",
      });
    }
  });

  // Mock Supplier B endpoint
  app.post("/supplierB/hotels", async (req, res) => {
    try {
      const request = searchSchema.parse(req.body);
      const hotels = await fetchSupplierB(request);

      res.json({ supplier: "Supplier B", hotels });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : "Supplier B failed",
      });
    }
  });

  // Start a hotel search workflow
  app.post("/api/search-hotels", async (req, res) => {
    try {
      const request = searchSchema.parse(req.body);
      const workflowId = `hotel-search-${randomUUID()}`;

      await client.workflow.start(hotelSearchWorkflow, {
        args: [request],
        taskQueue: TASK_QUEUE,
        workflowId,
      });

      res.status(202).json({
        success: true,
        workflowId,
        message: "Hotel search started",
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : "Invalid request",
      });
    }
  });

  // Get workflow result
  app.get("/api/search-hotels/:workflowId", async (req, res) => {
    try {
      const handle = client.workflow.getHandle(
        req.params.workflowId
      );

      const result = await handle.result();

      res.json({
        success: true,
        workflowId: req.params.workflowId,
        ...result,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Search failed",
      });
    }
  });

  // Cancel workflow
  app.delete("/api/search-hotels/:workflowId", async (req, res) => {
    try {
      const handle = client.workflow.getHandle(
        req.params.workflowId
      );

      await handle.cancel();

      res.json({
        success: true,
        message: "Hotel search cancellation requested",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Cancellation failed",
      });
    }
  });

  app.listen(PORT, () => {
    console.log(`Backend running at http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Backend startup failed:", error);
  process.exit(1);
});
