import express from 'express';
import cors from 'cors';

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();

// Only the React client's exact origin is allowed (never '*').
app.use(cors({ origin: CLIENT_ORIGIN }));

// Parse JSON request bodies. Must be registered before the routes.
app.use(express.json());

app.listen(PORT, () => {
  console.log(`Reading List API running on http://localhost:${PORT}`);
  console.log(`Allowed client origin: ${CLIENT_ORIGIN}`);
});
