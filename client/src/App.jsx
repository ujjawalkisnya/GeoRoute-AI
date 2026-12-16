import { useState } from "react";
import MapView from "./components/MapView";
import {
  Container,
  Typography,
  TextField,
  Button,
  Stack,
  Alert,
  CircularProgress,
  Box,
} from "@mui/material";
import { fetchPlan } from "./api";
import DayCard from "./components/DayCard";
import { toggleDay } from "./mapData";

export default function App() {
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [selectedDay, setSelectedDay] = useState("all");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setSelectedDay("all");

    const dest = destination.trim();
    const numDays = Number(days);
    if (!dest) {
      setError("Destination likho");
      return;
    }
    if (!Number.isInteger(numDays) || numDays < 1 || numDays > 7) {
      setError("Days 1 se 7 ke beech ek poora number hona chahiye");
      return;
    }

    setLoading(true);
    try {
      const data = await fetchPlan(dest, numDays);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        GeoRoute AI
      </Typography>

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <TextField
            label="Destination"
            placeholder="Udaipur"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          />
          <TextField
            label="Days (1-7)"
            type="number"
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? "Plan ban raha hai..." : "Plan banao"}
          </Button>
        </Stack>
      </Box>

      {loading && (
        <Box sx={{ mt: 3, textAlign: "center" }}>
          <CircularProgress />
          <Typography variant="body2">Pehli baar 20-40 sec lag sakte hain</Typography>
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 3 }}>
          {error}
        </Alert>
      )}

      {result && (
        <Stack spacing={2} sx={{ mt: 3 }}>
          <Typography variant="subtitle1">
            {result.destination}: {result.suggestedCount} me se {result.validCount} places valid mile
          </Typography>

          <Box
            sx={{
              display: "grid",
              gap: 2,
              gridTemplateColumns: { xs: "1fr", md: "1.2fr 1fr" },
              alignItems: "start",
            }}
          >
            <Box sx={{ position: { md: "sticky" }, top: { md: 16 } }}>
              <MapView
                plan={result.plan}
                center={[result.center.lat, result.center.lon]}
                selectedDay={selectedDay}
                onSelectDay={setSelectedDay}
              />
            </Box>

            <Stack spacing={2}>
              {result.plan.map((p) => (
                <DayCard
                  key={p.day}
                  plan={p}
                  selected={selectedDay === p.day}
                  onSelect={() => setSelectedDay((prev) => toggleDay(prev, p.day))}
                />
              ))}
            </Stack>
          </Box>

          <Typography variant="body2">
            Total: Random {result.totals.randomKm} km, Optimized {result.totals.optimizedKm} km (
            {result.totals.savedVsRandomPct ?? 0}% kam)
          </Typography>

          {result.rejected.length > 0 && (
            <Alert severity="warning">
              Hata diye gaye: {result.rejected.map((r) => r.name).join(", ")}
            </Alert>
          )}
        </Stack>
      )}
    </Container>
  );
}