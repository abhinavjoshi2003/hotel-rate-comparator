import { useState } from "react";
import "./App.css";

interface Hotel {
  hotelId: string;
  name: string;
  price: number;
  supplier: string;
}

interface SearchResult {
  success: boolean;
  workflowId?: string;
  hotel?: Hotel | null;
  message?: string;
  error?: string;
}

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

function App() {
  const [city, setCity] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");

  const [loading, setLoading] = useState(false);
  const [workflowId, setWorkflowId] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState("");

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setResult(null);
    setWorkflowId("");

    try {
      // Start Temporal workflow
      const startResponse = await fetch(`${API_URL}/api/search-hotels`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ city, checkIn, checkOut }),
      });

      const startData = await startResponse.json();

      if (!startResponse.ok) {
        throw new Error(startData.error || "Unable to start search");
      }

      const id = startData.workflowId;
      setWorkflowId(id);

      // Wait for workflow result
      const resultResponse = await fetch(`${API_URL}/api/search-hotels/${id}`);

      const resultData: SearchResult = await resultResponse.json();

      if (!resultResponse.ok) {
        throw new Error(resultData.error || "Hotel search failed");
      }

      setResult(resultData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
      setWorkflowId("");
    }
  }

  async function handleCancel() {
    if (!workflowId) return;

    try {
      const response = await fetch(
        `${API_URL}/api/search-hotels/${workflowId}`,
        { method: "DELETE" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Cancellation failed");
      }

      setError("Search cancelled successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancellation failed");
    }
  }

  return (
    <main className="page">
      <nav className="navbar">
        <h2>StayFinder</h2>
        <span>Hotel Rate Comparator</span>
      </nav>

      <section className="hero">
        <p className="eyebrow">SMART HOTEL SEARCH</p>
        <h1>Find the best hotel rates.</h1>
        <p className="subtitle">
          Compare hotel prices from multiple suppliers and discover the cheapest
          available rate.
        </p>

        <form className="search-card" onSubmit={handleSearch}>
          <div className="field">
            <label>Destination</label>
            <input
              type="text"
              placeholder="Enter city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>Check-in</label>
            <input
              type="date"
              value={checkIn}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => setCheckIn(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>Check-out</label>
            <input
              type="date"
              value={checkOut}
              min={checkIn || new Date().toISOString().split("T")[0]}
              onChange={(e) => setCheckOut(e.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Searching..." : "Search Hotels"}
          </button>

          {loading && workflowId && (
            <button
              type="button"
              className="cancel-button"
              onClick={handleCancel}
            >
              Cancel Search
            </button>
          )}
        </form>

        {loading && (
          <div className="loading">
            <div className="spinner" />
            <p>Comparing hotel rates from suppliers...</p>
          </div>
        )}

        {error && <div className="error">{error}</div>}

        {result && (
          <div className="result-card">
            <p className="success-label">BEST AVAILABLE RATE</p>

            {result.hotel ? (
              <>
                <h2>{result.hotel.name}</h2>
                <p className="supplier">Provided by {result.hotel.supplier}</p>
                <h1>₹{result.hotel.price.toLocaleString("en-IN")}</h1>
                <p className="hotel-id">Hotel ID: {result.hotel.hotelId}</p>
              </>
            ) : (
              <h2>{result.message || "No hotels found"}</h2>
            )}
          </div>
        )}
      </section>

      <footer>Powered by Temporal Workflows · React · TypeScript</footer>
    </main>
  );
}

export default App;
