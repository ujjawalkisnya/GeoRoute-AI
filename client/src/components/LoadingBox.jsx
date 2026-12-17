import { useEffect, useState } from "react";
import { Box, CircularProgress, Typography } from "@mui/material";

export default function LoadingBox() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <Box sx={{ mt: 3, textAlign: "center" }}>
      <CircularProgress />
      <Typography variant="body2">Plan ban raha hai... {seconds} sec</Typography>
      <Typography variant="caption" color="text.secondary">
        Pehli baar 20-40 sec lag sakte hain (Gemini, location check, route)
      </Typography>
    </Box>
  );
}