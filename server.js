// server.js
const express = require("express");
const axios = require("axios");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(cors());

const API_KEY = process.env.API_KEY;
const INTEGRATION_ID = process.env.INTEGRATION_ID;
const IFRAME_ID = process.env.IFRAME_ID;
const PORT = process.env.PORT || 3000;

app.post("/pay", async (req, res) => {
  try {
    const { amount, name, email, phone, governorate } = req.body;

    // تقسيم الاسم الكامل
    const first_name = name.split(" ")[0] || name;
    const last_name = name.split(" ").slice(1).join(" ") || name;

    // 1. Auth
    const auth = await axios.post(
      "https://accept.paymob.com/api/auth/tokens",
      { api_key: API_KEY },
      { headers: { "Content-Type": "application/json" } }
    );
    const token = auth.data.token;

    // 2. Create Order
    const order = await axios.post(
      "https://accept.paymob.com/api/ecommerce/orders",
      {
        auth_token: token,
        delivery_needed: false,  // Boolean صحيح
        amount_cents: amount * 100,
        currency: "EGP",
        items: []
      },
      { headers: { 'Content-Type': 'text/plain;charset=utf-8'  } }
    );
    const order_id = order.data.id;

    // 3. Payment Key
    const paymentKey = await axios.post(
      "https://accept.paymob.com/api/acceptance/payment_keys",
      {
        auth_token: token,
        amount_cents: amount * 100,
        expiration: 3600,
        order_id: order_id,
        billing_data: {
          first_name,
          last_name,
          email,
          phone_number: phone,
          apartment: "NA",
          floor: "NA",
          street: "NA",
          building: "NA",
          shipping_method: "NA",
          postal_code: "NA",
          city: governorate || "Cairo", // استخدام المحافظة المختارة
          country: "EG",
          state: "NA"
        },
        currency: "EGP",
        integration_id: parseInt(INTEGRATION_ID)
      },
      { headers: { "Content-Type": "application/json" } }
    );

    const finalToken = paymentKey.data.token;
    const iframeURL = `https://accept.paymob.com/api/acceptance/iframes/${IFRAME_ID}?payment_token=${finalToken}`;

    res.json({ iframe_url: iframeURL });

  } catch (err) {
    console.error("Paymob Error:", err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data || err.message });
  }
});

app.listen(PORT, () => console.log(`Paymob server running on port ${PORT}`));