import express from "express";
import dotenv from "dotenv";
import bodyParser from "body-parser";
import { encrypt, decrypt } from "./jiwebCrypto.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


dotenv.config();

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.static("public"));
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});


const {
  MERCHANT_ID,
  ACCESS_CODE,
  WORKING_KEY,
  JIWEB_URL,
  BASE_URL,
  PORT
} = process.env;

app.post("/pay", (req, res) => {
  const { amount, reference } = req.body;
  const orderId = "ORD" + Date.now();

  const payload = [
    `merchant_id=${MERCHANT_ID}`,
    `order_id=${orderId}`,
    `amount=${amount}`,
    `currency=512`,
    `redirect_url=${BASE_URL}/return`,
    `cancel_url=${BASE_URL}/cancel`,
    `language=EN`,
    `billing_name=${reference}`
  ].join("&");

  const encRequest = encrypt(payload, WORKING_KEY);

  res.send(`
    <html>
      <body onload="document.forms[0].submit()">
        <form method="POST" action="${JIWEB_URL}">
          <input type="hidden" name="encRequest" value="${encRequest}" />
          <input type="hidden" name="access_code" value="${ACCESS_CODE}" />
        </form>
        <p>Redirecting to Bank Muscat...</p>
      </body>
    </html>
  `);
});

app.post("/return", (req, res) => {
  const decrypted = decrypt(req.body.encResp, WORKING_KEY);
  const params = Object.fromEntries(
    decrypted.split("&").map(p => p.split("="))
  );

  if (params.order_status === "Success") {
    res.redirect("/success.html");
  } else {
    res.redirect("/failure.html");
  }
});

app.post("/cancel", (req, res) => {
  res.redirect("/failure.html");
});

app.listen(PORT || 3000, () =>
  console.log(`✅ Server running on http://localhost:${PORT || 3000}`)
);

function handleReturn(req, res) {
  const encResp = req.body?.encResp || req.query?.encResp;
  if (!encResp) return res.status(400).send("Missing encResp");

  const decrypted = decrypt(encResp, process.env.WORKING_KEY);

  const params = Object.fromEntries(
    decrypted.split("&").map(p => p.split("="))
  );

  if (params.order_status === "Success") return res.redirect("/success.html");
  return res.redirect("/failure.html");
}

app.post("/return", handleReturn);
app.get("/return", handleReturn);

app.post("/cancel", (req, res) => res.redirect("/failure.html"));
app.get("/cancel", (req, res) => res.redirect("/failure.html"));
