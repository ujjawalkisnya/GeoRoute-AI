const express = require('express');
const { runSolver } = require('./solverRunner');

const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/optimize', async (req, res) => {
  const { places } = req.body;

  if (!Array.isArray(places) || places.length < 2) {
    return res.status(400).json({ error: 'Kam se kam 2 places do' });
  }
  const valid = places.every(
    (p) => typeof p.lat === 'number' && typeof p.lon === 'number'
  );
  if (!valid) {
    return res.status(400).json({ error: 'Har place me number wale lat aur lon chahiye' });
  }

  try {
    const result = await runSolver(places);
    const route = result.order.map((i) => places[i]);
    res.json({ route, naiveKm: result.nnKm, optimizedKm: result.optKm });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server chal raha hai: http://localhost:${PORT}`));