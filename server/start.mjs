import Stripe from "stripe";
import { createPaymentServer } from "./payments.mjs";

const {
  STRIPE_SECRET_KEY: key,
  STRIPE_WEBHOOK_SECRET: signingSecret,
  PAYMENT_MODE: mode = "simulator",
  APP_URL: origin = "http://localhost:5173",
} = process.env;
if (
  !["simulator", "stripe"].includes(mode) ||
  !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
)
  throw Error("Choose simulator or stripe and a local APP_URL");
if (
  mode === "stripe" &&
  (!key?.startsWith("sk_test_") || !signingSecret?.startsWith("whsec_"))
)
  throw Error("Stripe requires a test secret key and webhook signing secret.");
const stripe = mode === "stripe" ? new Stripe(key) : null;
createPaymentServer({ stripe, signingSecret, origin }).listen(
  4242,
  "127.0.0.1",
  () => {
    console.log(`Local payments: ${mode} on 127.0.0.1:4242`);
  },
);
