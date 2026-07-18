import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import twilio from "twilio";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse incoming JSON bodies
  app.use(express.json());

  // API Route to send SMS via Twilio
  app.post("/api/send-sms", async (req, res) => {
    const { to, message } = req.body;

    if (!to || !message) {
      return res.status(400).json({ error: "Missing 'to' or 'message' parameters" });
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !fromNumber) {
      console.warn("Twilio credentials not fully configured. Logging SMS message to console instead.");
      console.log(`\n--- [SMS SECURE MOCK LOG] ---\nTo: ${to}\nMessage: ${message}\n-----------------------------\n`);
      return res.json({
        success: true,
        mocked: true,
        info: "Twilio credentials missing in server environment. SMS logged to console.",
        message
      });
    }

    try {
      const client = twilio(accountSid, authToken);
      const smsResponse = await client.messages.create({
        body: message,
        from: fromNumber,
        to: to
      });
      console.log(`SMS sent successfully via Twilio to ${to}. SID: ${smsResponse.sid}`);
      return res.json({ success: true, sid: smsResponse.sid });
    } catch (error: any) {
      console.error("Twilio SMS send failure:", error);
      return res.status(500).json({
        success: false,
        error: error.message || "Failed to send SMS via Twilio API"
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
