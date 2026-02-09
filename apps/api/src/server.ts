import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import "dotenv/config";
import { apiLimiter } from "./middlewares/rateLimit";
import { adminProductsRouter } from "./routes/admin.products.routes";
import { authRouter } from "./routes/auth.routes";
import { notFound, errorHandler } from "./middlewares/errorHandler";
 
const app = express();
 
app.use(helmet());
app.use(apiLimiter);

app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") || "*" }));

app.use(express.json());

app.use(morgan("dev"));
 
app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/api/admin/products", adminProductsRouter);
app.use("/api/auth", authRouter);
 
app.use(notFound);
app.use(errorHandler);
 
const port = Number(process.env.PORT || 4000);

app.listen(port, () => console.log(`API running on http://localhost:${port}`));


 