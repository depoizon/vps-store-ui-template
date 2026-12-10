import express from "express";
import { getDb } from "../db/database.js";

export const osRouter = express.Router();

osRouter.get("/", async (_req, res) => {
  const db = await getDb();
  const operatingSystems = await db.all("SELECT * FROM operating_systems WHERE is_available = 1 AND name IN ('Ubuntu', 'Debian', 'Fedora') ORDER BY CASE name WHEN 'Ubuntu' THEN 1 WHEN 'Debian' THEN 2 WHEN 'Fedora' THEN 3 ELSE 4 END");
  res.json({ operatingSystems });
});
