const express = require("express");
const path = require("path");

const app = express();
app.disable("x-powered-by");

app.get("/health", (_req, res) => res.status(200).json({ status: "ok" }));

app.use(express.static(path.join(__dirname, "public"), {
  index: "index.html",
  maxAge: "1h"
}));

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const port = process.env.PORT || 3000;
app.listen(port, "0.0.0.0", () => console.log("cageside. listening on " + port));
