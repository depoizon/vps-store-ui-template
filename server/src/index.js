import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { initDb } from "./db/database.js";
import { authRouter } from "./routes/auth.js";
import { productRouter } from "./routes/products.js";
import { osRouter } from "./routes/operatingSystems.js";
import { orderRouter } from "./routes/orders.js";
import { adminRouter } from "./routes/admin.js";
import { startTelegramRegisterBot } from "./services/telegram.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan(env.isProduction ? "combined" : "dev"));

app.get("/api/health", (_req, res) => res.json({ ok: true, name: "KYYCAA STORE API" }));
app.use("/api/auth", authRouter);
app.use("/api/products", productRouter);
app.use("/api/operating-systems", osRouter);
app.use("/api/orders", orderRouter);
app.use("/api/admin", adminRouter);

app.use((_req, res) => res.status(404).json({ message: "Route tidak ditemukan" }));
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: "Terjadi error server" });
});

await initDb();
startTelegramRegisterBot();

app.listen(env.port, "127.0.0.1", () => {
  console.log(`KYYCAA STORE API berjalan di http://localhost:${env.port}`);
});
