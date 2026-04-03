import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import { authorizeRoles } from "../middlewares/roleMiddleware.js";
import {
  getMyLearningPath,
  updateLearningPathFromQuiz,
  getPersonalizedQuizRecommendations,
  getPerformanceAnalytics,
  generateAdaptiveQuiz,
  getScoreHistory,
  bulkUpdateLearningPaths
} from "../controllers/learningPathController.js";

const router = express.Router();

// Student routes
router.get("/my-path", protect, authorizeRoles("student"), getMyLearningPath);
router.post("/update-from-quiz", protect, authorizeRoles("student"), updateLearningPathFromQuiz);
router.get("/recommendations", protect, authorizeRoles("student"), getPersonalizedQuizRecommendations);
router.get("/analytics", protect, authorizeRoles("student"), getPerformanceAnalytics);
router.get("/score-history", protect, authorizeRoles("student"), getScoreHistory);
router.post("/bulk-update-learning-paths", protect, authorizeRoles("student"), bulkUpdateLearningPaths);
router.post("/generate-adaptive-quiz", protect, authorizeRoles("student"), generateAdaptiveQuiz);

// Faculty routes (for monitoring student progress)
router.get("/student/:studentId", protect, authorizeRoles("faculty", "admin"), async (req, res) => {
  try {
    const { studentId } = req.params;
    const LearningPath = (await import("../models/LearningPath.js")).default;
    const learningPath = await LearningPath.findOne({ student: studentId }).populate("topics.recommendedMaterials");
    
    if (!learningPath) {
      return res.status(404).json({ error: "Learning path not found" });
    }
    
    res.json(learningPath);
  } catch (error) {
    console.error("Get student learning path error:", error);
    res.status(500).json({ error: "Failed to fetch student learning path" });
  }
});

// Admin routes (for system-wide analytics)
router.get("/analytics/class-performance", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const LearningPath = (await import("../models/LearningPath.js")).default;
    const User = (await import("../models/User.js")).default;
    
    const learningPaths = await LearningPath.find({})
      .populate("student", "fullName email")
      .lean();
    
    // Calculate class-wide metrics
    const classMetrics = {
      totalStudents: learningPaths.length,
      averageProgress: learningPaths.reduce((sum, lp) => sum + lp.overallProgress, 0) / learningPaths.length,
      strugglingStudents: learningPaths.filter(lp => lp.overallProgress < 50).length,
      masteredStudents: learningPaths.filter(lp => lp.overallProgress >= 80).length,
      topicDistribution: calculateTopicDistribution(learningPaths)
    };
    
    res.json(classMetrics);
  } catch (error) {
    console.error("Class analytics error:", error);
    res.status(500).json({ error: "Failed to fetch class analytics" });
  }
});

function calculateTopicDistribution(learningPaths) {
  const topicStats = {};
  
  learningPaths.forEach(lp => {
    lp.topics.forEach(topic => {
      if (!topicStats[topic.topicName]) {
        topicStats[topic.topicName] = {
          totalStudents: 0,
          averageAccuracy: 0,
          strugglingCount: 0,
          masteredCount: 0
        };
      }
      
      topicStats[topic.topicName].totalStudents++;
      topicStats[topic.topicName].averageAccuracy += topic.accuracy;
      
      if (topic.masteryStatus === "STRUGGLING") {
        topicStats[topic.topicName].strugglingCount++;
      } else if (topic.masteryStatus === "MASTERED") {
        topicStats[topic.topicName].masteredCount++;
      }
    });
  });
  
  // Calculate averages
  Object.keys(topicStats).forEach(topicName => {
    const stats = topicStats[topicName];
    stats.averageAccuracy = stats.averageAccuracy / stats.totalStudents;
  });
  
  return topicStats;
}

export default router;
