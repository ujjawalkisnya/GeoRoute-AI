import { Accordion, AccordionSummary, AccordionDetails, Typography } from "@mui/material";

export default function RejectedList({ rejected }) {
  if (!rejected || rejected.length === 0) return null;

  return (
    <Accordion variant="outlined">
      <AccordionSummary>
        <Typography>Hataye gaye places ({rejected.length}) ▾</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          {rejected.map((r) => (
            <li key={`${r.day}-${r.name}`}>
              {r.name} (Day {r.day}): {r.reason}
            </li>
          ))}
        </ul>
        <Typography variant="caption" color="text.secondary">
          Ye jagahein OpenStreetMap par nahi mili ya destination se bahut door thi. Kuch asli
          jagahein bhi OSM me alag naam se hoti hain.
        </Typography>
      </AccordionDetails>
    </Accordion>
  );
}