import "dotenv/config";
import express from "express";
import { supabase } from "./utils/supabase.js";
import cors from "cors";
import {
  Client,
  Environment,
  LogLevel,
  OrdersController
} from "@paypal/paypal-server-sdk";

import userRouter from "./routes/users.js";
import postRouter from "./routes/posts.js";
import authRouter from "./routes/auth.js";
import messagesRouter from "./routes/messages.js";
import chatsRouter from "./routes/chats.js";
import exchangeRequestsRouter from "./routes/exchangeRequests.js";
import paypalRouter from "./routes/paypal.js";

const app = express();
const port = 8000;

app.use(cors());
app.use(express.json());

app.use("/users", userRouter);
app.use("/posts", postRouter);
app.use("/auth", authRouter);
app.use("/messages", messagesRouter);
app.use("/chats", chatsRouter);
app.use("/exchange-requests", exchangeRequestsRouter);
app.use("/api", paypalRouter);

app.listen(port, () =>
  console.log(`Listening at http://localhost:${port}`)
);
