import { useState } from "react";
import {
  Container,
  Typography,
  TextField,
  Button,
  Stack,
  Alert,
  Box,
  Chip,
} from "@mui/material";
import { fetchPlan } from "./api";
import { toggleDay } from "./mapData";
import DayCard from "./components/DayCard";
import MapView from "./components/MapView";
import LoadingBox from "./components/LoadingBox";
import RejectedList from "./components/RejectedList";

const EXAMPLES = ["Jaipur", "Udaipur", "Goa", "Manali"];

export default function App() {
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [selectedDay, setSelectedDay] = useState("all");

  async function runPlan() {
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

  function handleSubmit(e) {
    e.preventDefault();
    runPlan();
  }

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Typography variant="h4">GeoRoute AI</Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        AI se places, OpenStreetMap se verify, C++ 2-Opt se chhota route
      </Typography>

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <TextField
            label="Destination"
            placeholder="Udaipur"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          />
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {EXAMPLES.map((name) => (
              <Chip
                key={name}
                label={name}
                variant="outlined"
                onClick={() => setDestination(name)}
              />
            ))}
          </Stack>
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

      {loading && <LoadingBox />}

      {error && (
        <Alert
          severity="error"
          sx={{ mt: 3 }}
          action={
            <Button color="inherit" size="small" onClick={runPlan} disabled={loading}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {result && (
        <Stack spacing={2} sx={{ mt: 3 }}>
          <Typography variant="subtitle1">
            {result.destination}: {result.suggestedCount} me se {result.validCount} places valid
            mile
          </Typography>

          {result.totals.randomKm > 0 && (
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip label={`Random: ${result.totals.randomKm} km`} />
              <Chip label={`Optimized: ${result.totals.optimizedKm} km`} color="primary" />
              <Chip label={`Saved: ${result.totals.savedVsRandomPct ?? 0}%`} color="success" />
            </Stack>
          )}

          <Box
            sx={{
              display: "grid",
              gap: 2,
              gridTemplateColumns: { xs: "1fr", md: "1.3fr 1fr" },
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
                  onSelect={() => setSelectedDay(toggleDay(selectedDay, p.day))}
                />
              ))}
            </Stack>
          </Box>

          <RejectedList rejected={result.rejected} />
        </Stack>
      )}
    </Container>
  );
}