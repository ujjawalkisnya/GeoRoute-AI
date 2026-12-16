import { Card, CardContent, Typography, Stack, Chip, Alert } from "@mui/material";
import { dayColor } from "../mapData";

export default function DayCard({ plan, selected, onSelect }) {
  const color = dayColor(plan.day);

  return (
    <Card
      variant="outlined"
      onClick={onSelect}
      sx={{
        cursor: "pointer",
        borderWidth: 2,
        borderColor: selected ? color : undefined,
      }}
    >
      <CardContent>
        <Typography
          variant="h6"
          gutterBottom
          sx={{ color: selected ? color : "inherit" }}
        >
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