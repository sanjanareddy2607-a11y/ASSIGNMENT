import express from "express";
import { requestId } from "./middleware/requestId";
import { loggingMiddleware } from "./middleware/logging";
import quoteRoutes from "./routes/quoteRoutes";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(requestId);
app.use(loggingMiddleware);
app.use("/api", quoteRoutes);

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

export default app;
