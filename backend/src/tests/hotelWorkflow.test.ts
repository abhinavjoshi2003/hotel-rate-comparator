import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Worker } from "@temporalio/worker";
import { TestWorkflowEnvironment } from "@temporalio/testing";
import type { Hotel } from "../types/hotel.js";

const hotelA: Hotel = {
  hotelId: "A101",
  name: "Grand Hotel",
  price: 3000,
  supplier: "Supplier A",
};

const hotelB: Hotel = {
  hotelId: "B201",
  name: "Comfort Inn",
  price: 2500,
  supplier: "Supplier B",
};

const workflowPath = fileURLToPath(
  new URL("../workflows/hotelWorkflow.ts", import.meta.url)
);

describe("Hotel search workflow", () => {
  let testEnv: TestWorkflowEnvironment;

  before(async () => {
    testEnv = await TestWorkflowEnvironment.createTimeSkipping();
  });

  after(async () => {
    await testEnv.teardown();
  });

    async function executeWorkflow(
    fetchA: () => Promise<Hotel[]>,
    fetchB: () => Promise<Hotel[]>,
  ) {
    const taskQueue = `hotel-test-${randomUUID()}`;

    const worker = await Worker.create({
      connection: testEnv.nativeConnection,
      namespace: testEnv.namespace,
      taskQueue,
      workflowsPath: workflowPath,
      activities: {
        fetchHotelsFromA: fetchA,
        fetchHotelsFromB: fetchB,
      },
    });

    return worker.runUntil(async () => {
      return await testEnv.client.workflow.execute(
        (await import("../workflows/hotelWorkflow.js")).hotelSearchWorkflow,
        {
          taskQueue,
          workflowId: randomUUID(),
          args: [
            {
              city: "Silchar",
              checkIn: "2026-12-10",
              checkOut: "2026-12-12",
            },
          ],
        },
      );
    });
  }

  it("selects Supplier A when A is cheaper", async () => {
    const result = await executeWorkflow(
      async () => [hotelA],
      async () => [{ ...hotelB, price: 4000 }],
    );
    assert.equal(result.hotel?.supplier, "Supplier A");
    assert.equal(result.hotel?.price, 3000);
  });

  it("selects Supplier B when B is cheaper", async () => {
    const result = await executeWorkflow(
      async () => [{ ...hotelA, price: 4000 }],
      async () => [hotelB],
    );
    assert.equal(result.hotel?.supplier, "Supplier B");
  });

  it("selects Supplier A when prices are equal", async () => {
    const result = await executeWorkflow(
      async () => [{ ...hotelA, price: 3000 }],
      async () => [{ ...hotelB, price: 3000 }],
    );
    assert.equal(result.hotel?.supplier, "Supplier A");
  });

  it("uses Supplier B when Supplier A fails", async () => {
    const result = await executeWorkflow(
      async () => { throw new Error("A failed"); },
      async () => [hotelB],
    );
    assert.equal(result.hotel?.supplier, "Supplier B");
  });

  it("returns a failure result when both suppliers fail", async () => {
  const result = await executeWorkflow(
    async () => {
      throw new Error("A failed");
    },
    async () => {
      throw new Error("B failed");
    },
  );

  assert.equal(result.hotel, null);
  assert.match(result.message, /Both hotel suppliers failed/);
});

  it("uses available hotels when one supplier returns empty", async () => {
    const result = await executeWorkflow(
      async () => [],
      async () => [hotelB],
    );
    assert.equal(result.hotel?.supplier, "Supplier B");
  });

  it("returns no hotels when both suppliers return empty", async () => {
    const result = await executeWorkflow(
      async () => [],
      async () => [],
    );
    assert.equal(result.hotel, null);
    assert.equal(result.message, "No hotels found");
  });

  it("retries Supplier A twice before succeeding", async () => {
    let attempts = 0;

    const result = await executeWorkflow(
      async () => {
        attempts++;
        if (attempts <= 2) throw new Error("Temporary A failure");
        return [hotelA];
      },
      async () => [{ ...hotelB, price: 4000 }],
    );

    assert.equal(attempts, 3);
    assert.equal(result.hotel?.supplier, "Supplier A");
  });

  it("continues when a supplier exceeds the timeout", async () => {
  const result = await executeWorkflow(
    async () =>
      new Promise<Hotel[]>((resolve) => {
        setTimeout(() => resolve([hotelA]), 7000);
      }),
    async () => [hotelB],
  );

  assert.equal(result.hotel?.supplier, "Supplier B");
});

  

    
it("supports user cancellation", async () => {
  const taskQueue = `hotel-cancel-${randomUUID()}`;

  let startedCount = 0;
  let resolveActivitiesStarted!: () => void;

  const activitiesStarted = new Promise<void>((resolve) => {
    resolveActivitiesStarted = resolve;
  });

  const slowActivity = async (): Promise<Hotel[]> => {
    startedCount++;

    if (startedCount === 2) {
      resolveActivitiesStarted();
    }

    // Finite delay: allows the worker to shut down cleanly.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return [];
  };

  const worker = await Worker.create({
    connection: testEnv.nativeConnection,
    namespace: testEnv.namespace,
    taskQueue,
    workflowsPath: workflowPath,
    activities: {
      fetchHotelsFromA: slowActivity,
      fetchHotelsFromB: slowActivity,
    },
  });

  await worker.runUntil(async () => {
    const handle = await testEnv.client.workflow.start(
      (await import("../workflows/hotelWorkflow.js")).hotelSearchWorkflow,
      {
        taskQueue,
        workflowId: randomUUID(),
        args: [
          {
            city: "Silchar",
            checkIn: "2026-12-10",
            checkOut: "2026-12-12",
          },
        ],
      },
    );

    // Ensure both supplier activities have actually started.
    await activitiesStarted;

    await handle.cancel();

    await assert.rejects(handle.result());
  });
});
})
