import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import { bulkUpdateLearningPaths } from "../controllers/bulkUpdateController.js";

const router = express.Router();

// Bulk update learning paths for existing quiz data
router.post("/update-learning-paths", protect, authorizeRoles("student"), bulkUpdateLearningPaths);

export default router;
