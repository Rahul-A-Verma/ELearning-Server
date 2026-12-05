import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, ".env") });

import express from "express";
import connectDb from "./database/db.js";
import Razorpay from "razorpay";
import cors from "cors";
import dns from "node:dns";

import userRoute from "./routes/userRoutes.js";
import adminRoute from "./routes/adminRoutes.js";
import courseRoute from "./routes/courseRoute.js";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

export const instance =
  process.env.Razorpay_Key && process.env.Razorpay_Secret
    ? new Razorpay({
        key_id: process.env.Razorpay_Key,
        key_secret: process.env.Razorpay_Secret,
      })
    : null;

const app = express();
const port = process.env.PORT || 5000;

app.use(express.json());
app.use(cors());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (req, res) => {
  res.send("Hello");
});

app.use("/api", userRoute);
app.use("/api", adminRoute);
app.use("/api", courseRoute);

app.listen(port, () => {
  console.log(`server is running ${port}`);
  connectDb();
});