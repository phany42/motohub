const path = require("path");
const { createApp } = require("./lib/app");

const port = Number(process.env.PORT || 5000);
const app = createApp({
  dataDir: process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, "data"),
  distDir: path.join(__dirname, "..", "frontend", "dist"),
  adminToken: process.env.ADMIN_TOKEN || "",
  origins: String(process.env.CORS_ORIGINS || "").split(",").map((origin) => origin.trim()).filter(Boolean),
  allowAllOrigins: process.env.CORS_ALLOW_ALL === "true",
});

app.listen(port, () => console.log(`MotoHub server on http://localhost:${port}`));
