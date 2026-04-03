import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(express.json());

// Basic test route
app.get('/test', (req, res) => {
  res.json({ message: 'Server is working!' });
});

// Simple bulk update route
app.post('/api/quiz/result/bulk-update-learning-paths', async (req, res) => {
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

// Connect to MongoDB and start server
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/skillify')
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  });
