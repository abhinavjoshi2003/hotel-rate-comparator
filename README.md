# Hotel Rate Comparator

A full-stack hotel rate comparison application built with **React, TypeScript, Node.js, Express, and Temporal Workflows**.

The application searches two mock hotel suppliers in parallel, handles supplier failures and timeouts, and returns the cheapest available hotel.

## Features

- Search hotels by city, check-in date, and check-out date.
- Fetch hotel rates from Supplier A and Supplier B concurrently.
- Use Temporal workflows to orchestrate supplier requests.
- Retry failed supplier activities.
- Handle supplier timeouts, failures, and empty responses.
- Select the cheapest hotel from the available results.
- Deterministic tie-breaking: Supplier A wins when prices are equal.
- Cancel an ongoing search.
- View workflow status and results through the backend API.
- Automated workflow tests covering 10 scenarios.

## Tech Stack

**Frontend**

- React
- TypeScript
- Vite
- CSS

**Backend**

- Node.js
- TypeScript
- Express
- Zod

**Workflow Orchestration**

- Temporal
- Temporal TypeScript SDK

**Infrastructure**

- Docker Compose
- Temporal Web UI

## Project Structure

```text
hotel-rate-comparator/
├── backend/
│   ├── src/
│   │   ├── activities/
│   │   ├── suppliers/
│   │   ├── workflows/
│   │   ├── tests/
│   │   ├── types/
│   │   ├── server.ts
│   │   └── worker.ts
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   └── package.json
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js and npm
- Docker Desktop
- Git

## Setup and Execution

### 1. Start Temporal

From the project root:

```bash
docker compose up -d
```

Temporal UI:

http://localhost:8233

Temporal server address: `localhost:7233`

### 2. Configure the backend

Open a terminal:

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and configure the environment variables if required.

Start the backend API:

```bash
npm run dev
```

The API runs at:

http://localhost:5000

### 3. Start the Temporal worker

Open a second terminal:

```bash
cd backend
npm install
npm run worker
```

The worker listens on the `hotel-search-queue` task queue and executes the hotel search workflow.

### 4. Start the frontend

Open a third terminal:

```bash
cd frontend
npm install
```

Create a `.env` file in the frontend directory:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open the local URL printed by Vite, usually:

http://localhost:5173

## API Endpoints

| Method | Endpoint                         | Description                   |
| ------ | -------------------------------- | ----------------------------- |
| GET    | `/health`                        | Backend health check          |
| POST   | `/api/search-hotels`             | Start a hotel search workflow |
| GET    | `/api/search-hotels/:workflowId` | Retrieve workflow result      |
| DELETE | `/api/search-hotels/:workflowId` | Cancel a running workflow     |
| POST   | `/supplierA/hotels`              | Mock Supplier A endpoint      |
| POST   | `/supplierB/hotels`              | Mock Supplier B endpoint      |

### Search Request

```json
{
  "city": "Silchar",
  "checkIn": "2026-12-10",
  "checkOut": "2026-12-12"
}
```

The search endpoint starts a Temporal workflow and returns a workflow ID. The frontend uses this ID to retrieve the result or cancel the search.

## Workflow Design

1. The backend starts a Temporal hotel search workflow.
2. The workflow invokes Supplier A and Supplier B activities concurrently.
3. Each supplier activity has a timeout and retry policy.
4. Supplier errors and empty responses are handled independently.
5. Available hotels from successful suppliers are combined.
6. The workflow selects the lowest-priced hotel.
7. If both suppliers fail or return no hotels, an appropriate failure message is returned.
8. The user can cancel an ongoing workflow.

## Running Tests

From the backend directory:

```bash
npm test
```

The automated test suite covers:

1. Supplier A returns the cheaper hotel.
2. Supplier B returns the cheaper hotel.
3. Equal prices select Supplier A.
4. Supplier A fails while Supplier B succeeds.
5. Both suppliers fail.
6. One supplier returns an empty response.
7. Both suppliers return empty responses.
8. Supplier A fails twice before succeeding.
9. One supplier exceeds the timeout while the other succeeds.
10. User cancellation.

## Build

Backend:

```bash
cd backend
npm run build
```

Frontend:

```bash
cd frontend
npm run build
```

## Assumptions and Limitations

- Both suppliers are mock services; no real hotel provider APIs are integrated.
- Sample hotel data and prices are predefined.
- Prices are represented in INR.
- The application compares individual hotel offers and returns the cheapest available offer.
- Supplier A is selected when two offers have the same price.
- Supplier activities use a five-second timeout and a maximum of three attempts.
- The application demonstrates rate comparison only; it does not make hotel bookings or payments.
- Search results are not persisted in a separate application database.

## Future Improvements

- Integrate real hotel supplier APIs.
- Add persistent search history.
- Support multiple hotel results and filtering.
- Add authentication and user-specific saved searches.
- Add caching and monitoring for supplier performance.

---

**Built as a demonstration of distributed workflow orchestration using Temporal.**
