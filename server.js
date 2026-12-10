
const express = require("express");

const app = express();
const PORT = 3000;

// Allow the server to process JSON requests
app.use(express.json());

// First API endpoint
app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "Portfolio backend is running!",
        timestamp: new Date().toISOString()
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Backend server running at http://localhost:${PORT}`);
});
