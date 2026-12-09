import { supabase } from "../utils/supabase.js";
import {
  Client,
  Environment,
  LogLevel,
  OrdersController
} from "@paypal/paypal-server-sdk";
import express from "express";

const router = express.Router();

const notFound = (res) =>
  res.status(404).send("Resource not found.");
const fail = (res, err) =>
  res.status(500).send(`Request failed: ${err.message}`);

const client = new Client({
  clientCredentialsAuthCredentials: {
    oAuthClientId: process.env.PAYPAL_CLIENT_ID,
    oAuthClientSecret: process.env.PAYPAL_CLIENT_SECRET
  },
  timeout: 0,
  environment: Environment.Sandbox,
  logging: {
    logLevel: LogLevel.Info,
    logRequest: { logBody: true }, //turn off for prod
    logResponse: { logHeaders: true }
  }
});

const ordersController = new OrdersController(client);

//capture orders
router.post("/orders", async (req, res) => {
  try {
    const { cart } = req.body;
    //check for empty cart
    if (!cart || cart.length === 0) {
      return res.status(400).json({ error: "Cart is empty." });
    }

    const itemIds = cart.map((item) => item.id);

    const { data: dbItems, error } = await supabase
      .from("posts")
      .select("id, price")
      .in("id", itemIds);

    if (error) {
      throw new Error(`Supabase error: ${error.message}`);
    }

    if (!dbItems || dbItems.length !== new Set(itemIds).size) {
      return res
        .status(400)
        .json({ error: "One or more items were not found." });
    }

    const priceMap = new Map(
      dbItems.map((item) => [item.id, Number(item.price)])
    );
    //calc total cost
    const totalAmount = cart.reduce((sum, cartItem) => {
      const unitPrice = priceMap.get(cartItem.id) ?? 0;
      const quantity = cartItem.quantity ?? 1;
      return sum + unitPrice * quantity;
    }, 0);

    if (totalAmount <= 0) {
      return res
        .status(400)
        .json({ error: "Invalid order total." });
    }

    //format paypal req
    const collect = {
      body: {
        intent: "CAPTURE",
        purchaseUnits: [
          {
            amount: {
              currencyCode: "USD",
              value: totalAmount.toFixed(2)
            }
          }
        ]
      },
      prefer: "return=representation"
    };

    const { body, ...httpResponse } =
      await ordersController.createOrder(collect);
    const parsedBody =
      typeof body === "string" ? JSON.parse(body) : body;
    res.status(httpResponse.statusCode).json(parsedBody);
  } catch (error) {
    console.error("Failed to create order:", error);
    res.status(500).json({
      error: "Failed to create order.",
      details: error.message || error.result || error
    });
  }
});

// 2. Capture Order Route
router.post("/orders/:orderID/capture", async (req, res) => {
  try {
    const { orderID } = req.params;
    const collect = {
      id: orderID,
      prefer: "return=representation"
    };

    const { body, ...httpResponse } =
      await ordersController.captureOrder(collect);
    res.status(httpResponse.statusCode).json(JSON.parse(body));
  } catch (error) {
    console.error("Failed to capture order:", error);
    console.error("Failed to capture order:", error);
    res.status(error.statusCode || 500).json({
      error: "Failed to capture order.",
      details: error.result || error.message || error
    });
  }
});

export default router;
