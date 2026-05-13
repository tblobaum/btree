import "dotenv/config";
import express from "express";
import helmet from "helmet";
import { MedDaemon } from "./index.js";

const app = express();
const daemon = new MedDaemon();

app.use(helmet());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ name: "MED DAEMON", status: "online" });
});

app.post("/receive", async (req, res) => {
  try {
    const result = await daemon.receive(req.body);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(process.env.PORT || 3055, () => {
  console.log("MED DAEMON running");
});
