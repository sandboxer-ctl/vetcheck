const express = require("express");
const path = require("path");

const app = express();
app.disable("x-powered-by");

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.get("/health", (_req, res) => res.status(200).json({ status: "ok" }));

// Local static development has no D1 binding; fail closed instead of faking a saved check-in.
app.all("/api/*", (_req, res) => res.status(503).json({ error: "Shared check-in storage is available only in the Cloudflare preview environment." }));

app.use(express.static(path.join(__dirname, "public"), {
  index: "index.html",
  maxAge: "1h"
}));

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const port = process.env.PORT || 3000;
app.listen(port, "0.0.0.0", () => console.log("fetchvet listening on " + port));
