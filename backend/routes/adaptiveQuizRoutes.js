import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import {
  generateAdaptiveQuiz,
  updateAdaptiveLearning
} from "../controllers/adaptiveQuizController.js";

const router = express.Router();

// Generate adaptive quiz
router.post("/generate", protect, authorizeRoles("student"), generateAdaptiveQuiz);

// Update learning after adaptive quiz
router.post("/update-learning", protect, authorizeRoles("student"), updateAdaptiveLearning);

export default router;
