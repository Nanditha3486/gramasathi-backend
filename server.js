require("dotenv").config();
const express = require("express");
const { handleAI } = require("./controllers/aiController");
const aiRoutes = require("./routes/aiRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const app = express();

// Include JSON middleware
app.use(express.json());

// Use routes
app.use("/api/ai", aiRoutes);
app.use("/api/upload", uploadRoutes);

app.get("/", (req, res) => {
  res.send("GramaSathi AI backend running 🚀");
});

app.post("/ask", handleAI);

app.listen(3000, () => {
  console.log("Server running on port 3000");
});