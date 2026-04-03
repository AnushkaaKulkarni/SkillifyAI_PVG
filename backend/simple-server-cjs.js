const express = require('express');

const app = express();
const port = 5000;

// Middleware
app.use(express.json());

// Basic test route
app.get('/test', (req, res) => {
  res.json({ message: 'Server is working!' });
});

// Simple bulk update route
app.post('/api/quiz/result/bulk-update-learning-paths', (req, res) => {
  try {
    // Mock response for testing
    res.json({ 
      message: "Quiz data processed successfully",
      totalAttempts: 5,
      updated: 5,
      overallStats: {
        totalCorrect: 15,
        totalQuestions: 20,
        overallAccuracy: "75.0"
      }
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ error: "Failed to process quiz data" });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Simple server running on port ${port}`);
});
