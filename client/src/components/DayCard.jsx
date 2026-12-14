import { Card, CardContent, Typography, Stack, Chip, Alert } from "@mui/material";

export default function DayCard({ plan }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Day {plan.day}
        </Typography>

        {plan.skipped && <Alert severity="info">{plan.skipped}</Alert>}
        {plan.error && <Alert severity="error">{plan.error}</Alert>}

        <ol>
          {plan.route.map((p) => (
            <li key={p.name}>
              {p.name} <small>({p.area})</small>
            </li>
          ))}
        </ol>

        {plan.optimizedKm !== undefined && (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip label={`Random: ${plan.randomKm} km`} />
            <Chip label={`Optimized: ${plan.optimizedKm} km`} color="primary" />
            <Chip label={`Saved: ${plan.savedVsRandomPct ?? "-"}%`} color="success" />
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}