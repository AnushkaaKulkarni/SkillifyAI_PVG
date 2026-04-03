import LearningPath from "../models/LearningPath.js";
import QuizAttempt from "../models/QuizAttempt.js";
import Material from "../models/Material.js";
import { getAIResponse } from "../services/aiService.js";

// Get or create learning path for student
export const getMyLearningPath = async (req, res) => {
  try {
    const studentId = req.user._id;
    
    let learningPath = await LearningPath.findOne({ student: studentId }).populate("topics.recommendedMaterials");
    
    if (!learningPath) {
      learningPath = await LearningPath.create({ student: studentId });
    }
    
    res.json(learningPath);
  } catch (error) {
    console.error("Get learning path error:", error);
    res.status(500).json({ error: "Failed to fetch learning path" });
  }
};

// Update learning path based on quiz performance
export const updateLearningPathFromQuiz = async (req, res) => {
  try {
    const { quizAttemptId } = req.body;
    const studentId = req.user._id;
    
    const quizAttempt = await QuizAttempt.findById(quizAttemptId);
    if (!quizAttempt || quizAttempt.student.toString() !== studentId.toString()) {
      return res.status(404).json({ error: "Quiz attempt not found" });
    }
    
    let learningPath = await LearningPath.findOne({ student: studentId });
    if (!learningPath) {
      learningPath = await LearningPath.create({ student: studentId });
    }
    
    // Calculate quiz results
    const totalQuestions = quizAttempt.questions.length;
    const correctAnswers = quizAttempt.answers.filter((answer, index) => {
      return answer && (answer.selectedIndex === quizAttempt.questions[index].correctAnswer || 
                       answer.selectedOption === quizAttempt.questions[index].correctAnswer);
    }).length;
    
    const score = correctAnswers;
    const accuracy = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;
    
    // Track topic-wise performance
    const topicPerformance = {};
    
    // Update performance for each question
    quizAttempt.questions.forEach((question, index) => {
      const answer = quizAttempt.answers[index];
      const isCorrect = answer && (answer.selectedIndex === question.correctAnswer || answer.selectedOption === question.correctAnswer);
      
      // Better topic detection
      let topic = question.topic || "General";
      if (!topic || topic === "General") {
        topic = detectTopicFromQuestion(question.question);
      }
      
      // Initialize topic tracking
      if (!topicPerformance[topic]) {
        topicPerformance[topic] = {
          correct: 0,
          total: 0,
          score: 0,
          accuracy: 0
        };
      }
      
      topicPerformance[topic].total++;
      if (isCorrect) {
        topicPerformance[topic].correct++;
        topicPerformance[topic].score++;
      }
      
      topicPerformance[topic].accuracy = (topicPerformance[topic].correct / topicPerformance[topic].total) * 100;
      
      learningPath.updateTopicPerformance(topic, isCorrect, getQuestionDifficulty(question));
    });
    
    // Add quiz to history
    learningPath.quizHistory.push({
      quizId: quizAttempt._id,
      score: score,
      totalQuestions: totalQuestions,
      accuracy: accuracy,
      topics: Object.keys(topicPerformance).map(topicName => ({
        topicName,
        score: topicPerformance[topicName].score,
        accuracy: topicPerformance[topicName].accuracy
      })),
      attemptedAt: new Date()
    });
    
    // Keep only last 20 quizzes to prevent bloat
    if (learningPath.quizHistory.length > 20) {
      learningPath.quizHistory = learningPath.quizHistory.slice(-20);
    }
    
    await learningPath.save();
    
    // Get AI recommendations for weak areas
    const weakAreas = learningPath.getWeakAreas();
    if (weakAreas.length > 0) {
      await generateAIRecommendations(learningPath, weakAreas);
    }
    
    res.json({ 
      success: true, 
      learningPath,
      quizResults: {
        score,
        totalQuestions,
        accuracy,
        topicPerformance
      },
      weakAreas: weakAreas.length,
      recommendations: learningPath.getNextRecommendedTopics()
    });
  } catch (error) {
    console.error("Update learning path error:", error);
    res.status(500).json({ error: "Failed to update learning path" });
  }
};

// Get persistent score history
export const getScoreHistory = async (req, res) => {
  try {
    const studentId = req.user._id;
    
    const learningPath = await LearningPath.findOne({ student: studentId })
      .populate('quizHistory.quizId')
      .sort({ 'quizHistory.attemptedAt': -1 });
    
    if (!learningPath) {
      return res.json({ 
        history: [],
        overallStats: {
          totalQuizzes: 0,
          averageScore: 0,
          averageAccuracy: 0,
          bestScore: 0,
          recentTrend: 'stable'
        }
      });
    }
    
    const history = learningPath.quizHistory || [];
    const totalQuizzes = history.length;
    
    // Calculate overall statistics
    const overallStats = {
      totalQuizzes,
      averageScore: totalQuizzes > 0 ? history.reduce((sum, quiz) => sum + quiz.score, 0) / totalQuizzes : 0,
      averageAccuracy: totalQuizzes > 0 ? history.reduce((sum, quiz) => sum + quiz.accuracy, 0) / totalQuizzes : 0,
      bestScore: totalQuizzes > 0 ? Math.max(...history.map(q => q.score)) : 0,
      recentTrend: calculateTrend(history.slice(-5)) // Last 5 quizzes
    };
    
    res.json({
      history: history.reverse(), // Most recent first
      overallStats,
      topicPerformance: learningPath.topics.map(topic => ({
        topicName: topic.topicName,
        accuracy: topic.accuracy,
        totalAttempts: topic.totalAttempts,
        masteryStatus: topic.masteryStatus,
        currentLevel: topic.currentLevel
      }))
    });
    
  } catch (error) {
    console.error("Get score history error:", error);
    res.status(500).json({ error: "Failed to fetch score history" });
  }
};

// Helper function to calculate performance trend
function calculateTrend(recentQuizzes) {
  if (recentQuizzes.length < 2) return 'stable';
  
  const scores = recentQuizzes.map(q => q.accuracy);
  const firstHalf = scores.slice(0, Math.floor(scores.length / 2));
  const secondHalf = scores.slice(Math.floor(scores.length / 2));
  
  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
  
  const difference = secondAvg - firstAvg;
  
  if (difference > 10) return 'improving';
  if (difference < -10) return 'declining';
  return 'stable';
}

// Get personalized quiz recommendations
// Bulk update all existing quiz attempts to learning paths
export const bulkUpdateLearningPaths = async (req, res) => {
  try {
    const studentId = req.user._id;
    
    // Get all quiz attempts for this student
    const quizAttempts = await QuizAttempt.find({ student: studentId })
      .sort({ createdAt: -1 });
    
    if (quizAttempts.length === 0) {
      return res.json({ 
        message: "No quiz attempts found",
        updated: 0
      });
    }
    
    // Get or create learning path
    let learningPath = await LearningPath.findOne({ student: studentId });
    if (!learningPath) {
      learningPath = await LearningPath.create({ student: studentId });
    }
    
    let updatedCount = 0;
    
    // Process each quiz attempt
    for (const quizAttempt of quizAttempts) {
      // Skip if already in history
      const alreadyProcessed = learningPath.quizHistory?.some(
        history => history.quizId.toString() === quizAttempt._id.toString()
      );
      
      if (alreadyProcessed) continue;
      
      // Calculate quiz results
      const totalQuestions = quizAttempt.questions.length;
      const correctAnswers = quizAttempt.answers.filter((answer, index) => {
        return answer && (answer.selectedIndex === quizAttempt.questions[index].correctAnswer || 
                         answer.selectedOption === quizAttempt.questions[index].correctAnswer);
      }).length;
      
      const score = correctAnswers;
      const accuracy = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;
      
      // Track topic-wise performance
      const topicPerformance = {};
      
      // Update performance for each question
      quizAttempt.questions.forEach((question, index) => {
        const answer = quizAttempt.answers[index];
        const isCorrect = answer && (answer.selectedIndex === question.correctAnswer || answer.selectedOption === question.correctAnswer);
        
        // Detect topic
        let topic = question.topic || "General";
        if (!topic || topic === "General") {
          topic = detectTopicFromQuestion(question.question);
        }
        
        // Initialize topic tracking
        if (!topicPerformance[topic]) {
          topicPerformance[topic] = {
            correct: 0,
            total: 0,
            score: 0,
            accuracy: 0
          };
        }
        
        topicPerformance[topic].total++;
        if (isCorrect) {
          topicPerformance[topic].correct++;
          topicPerformance[topic].score++;
        }
        
        topicPerformance[topic].accuracy = (topicPerformance[topic].correct / topicPerformance[topic].total) * 100;
        
        learningPath.updateTopicPerformance(topic, isCorrect, getQuestionDifficulty(question));
      });
      
      // Add quiz to history
      if (!learningPath.quizHistory) learningPath.quizHistory = [];
      learningPath.quizHistory.push({
        quizId: quizAttempt._id,
        score: score,
        totalQuestions: totalQuestions,
        accuracy: accuracy,
        topics: Object.keys(topicPerformance).map(topicName => ({
          topicName,
          score: topicPerformance[topicName].score,
          accuracy: topicPerformance[topicName].accuracy
        })),
        attemptedAt: quizAttempt.createdAt || new Date()
      });
      
      updatedCount++;
    }
    
    // Keep only last 20 quizzes
    if (learningPath.quizHistory && learningPath.quizHistory.length > 20) {
      learningPath.quizHistory = learningPath.quizHistory.slice(-20);
    }
    
    await learningPath.save();
    
    res.json({ 
      message: "Learning path updated successfully",
      totalAttempts: quizAttempts.length,
      updated: updatedCount,
      learningPath: learningPath
    });
    
  } catch (error) {
    console.error("Bulk update learning paths error:", error);
    res.status(500).json({ error: "Failed to bulk update learning paths" });
  }
};

export const getPersonalizedQuizRecommendations = async (req, res) => {
  try {
    const studentId = req.user._id;
    
    const learningPath = await LearningPath.findOne({ student: studentId });
    if (!learningPath) {
      return res.json({ recommendations: [] });
    }
    
    const weakTopics = learningPath.getWeakAreas();
    const nextTopics = learningPath.getNextRecommendedTopics();
    
    // Generate AI-powered recommendations
    const prompt = `Based on a student's weak areas: ${weakTopics.map(t => t.topicName).join(", ")}, 
    suggest 3 specific learning strategies and question types that would help them improve. 
    Focus on adaptive learning techniques and personalized approaches.`;
    
    const aiRecommendations = await getAIResponse(prompt);
    
    res.json({
      weakAreas: weakTopics,
      nextTopics,
      aiRecommendations,
      adaptiveSettings: learningPath.adaptiveSettings
    });
  } catch (error) {
    console.error("Get recommendations error:", error);
    res.status(500).json({ error: "Failed to get recommendations" });
  }
};

// Get performance analytics
export const getPerformanceAnalytics = async (req, res) => {
  try {
    const studentId = req.user._id;
    const { timeframe = "30d" } = req.query;
    
    const learningPath = await LearningPath.findOne({ student: studentId });
    if (!learningPath) {
      return res.json({ analytics: null });
    }
    
    // Calculate performance metrics
    const totalTopics = learningPath.topics.length;
    const masteredTopics = learningPath.topics.filter(t => t.masteryStatus === "MASTERED").length;
    const strugglingTopics = learningPath.getWeakAreas();
    
    const topicPerformance = learningPath.topics.map(topic => ({
      name: topic.topicName,
      accuracy: topic.accuracy,
      level: topic.currentLevel,
      status: topic.masteryStatus,
      attempts: topic.totalAttempts
    }));
    
    // Performance trends (mock data for now)
    const performanceTrend = generatePerformanceTrend(learningPath);
    
    res.json({
      overview: {
        totalTopics,
        masteredTopics,
        strugglingTopics: strugglingTopics.length,
        overallProgress: learningPath.overallProgress
      },
      topicPerformance,
      performanceTrend,
      recommendations: learningPath.getNextRecommendedTopics()
    });
  } catch (error) {
    console.error("Get analytics error:", error);
    res.status(500).json({ error: "Failed to get analytics" });
  }
};

// Adaptive quiz generation
export const generateAdaptiveQuiz = async (req, res) => {
  try {
    const { topic, questionCount = 10 } = req.body;
    const studentId = req.user._id;
    
    const learningPath = await LearningPath.findOne({ student: studentId });
    if (!learningPath) {
      return res.status(404).json({ error: "Learning path not found" });
    }
    
    const topicPerformance = learningPath.topics.find(t => t.topicName === topic);
    const difficultyLevel = topicPerformance ? topicPerformance.currentLevel : 3;
    
    // Generate quiz with adaptive difficulty
    const quizConfig = {
      topic,
      difficultyLevel,
      questionCount,
      adaptiveMode: true,
      targetAccuracy: 75 // Target accuracy for this student
    };
    
    // AI-generated quiz questions based on difficulty
    const prompt = `Generate ${questionCount} quiz questions for topic "${topic}" at difficulty level ${difficultyLevel}/5.
    Questions should be multiple choice with 4 options. Format as JSON array with:
    {question, options: [A, B, C, D], correctAnswer: 0-3, explanation, difficulty: 1-5}`;
    
    const aiQuestions = await getAIResponse(prompt);
    
    res.json({
      quizConfig,
      questions: aiQuestions,
      adaptiveSettings: {
        difficultyLevel,
        targetAccuracy: quizConfig.targetAccuracy,
        adjustmentsEnabled: true
      }
    });
  } catch (error) {
    console.error("Generate adaptive quiz error:", error);
    res.status(500).json({ error: "Failed to generate adaptive quiz" });
  }
};

// Helper functions
function getQuestionDifficulty(question) {
  // Determine difficulty based on question characteristics
  if (question.question.length > 200) return 4; // Long questions are harder
  if (question.options && question.options.length > 4) return 3; // More options = harder
  return 3; // Default medium difficulty
}

function detectTopicFromQuestion(question) {
  const lowerQuestion = question.toLowerCase();
  
  // Mathematics topics
  if (lowerQuestion.includes('perimeter') || lowerQuestion.includes('area') || lowerQuestion.includes('square') || lowerQuestion.includes('rectangle')) {
    return 'Geometry';
  }
  if (lowerQuestion.includes('fraction') || lowerQuestion.includes('decimal') || lowerQuestion.includes('percent') || lowerQuestion.includes('%')) {
    return 'Fractions & Decimals';
  }
  if (lowerQuestion.includes('probability') || lowerQuestion.includes('die') || lowerQuestion.includes('dice') || lowerQuestion.includes('chance')) {
    return 'Probability';
  }
  if (lowerQuestion.includes('algebra') || lowerQuestion.includes('equation') || lowerQuestion.includes('x =') || lowerQuestion.includes('solve for')) {
    return 'Algebra';
  }
  if (lowerQuestion.includes('exponent') || lowerQuestion.includes('^') || lowerQuestion.includes('power')) {
    return 'Exponents';
  }
  if (lowerQuestion.includes('grams') || lowerQuestion.includes('kilograms') || lowerQuestion.includes('kg') || lowerQuestion.includes('weight')) {
    return 'Measurements';
  }
  
  // General fallback
  return 'Mathematics';
}

async function generateAIRecommendations(learningPath, weakAreas) {
  try {
    const prompt = `For a student struggling with these topics: ${weakAreas.map(t => t.topicName).join(", ")},
    recommend specific learning materials and strategies. Focus on addressing their weak areas with targeted approaches.`;
    
    const aiRecommendations = await getAIResponse(prompt);
    
    // Update learning path with AI recommendations
    // This could be extended to actually find and link relevant materials
    return aiRecommendations;
  } catch (error) {
    console.error("AI recommendation error:", error);
    return null;
  }
}

function generatePerformanceTrend(learningPath) {
  // Generate mock performance trend data
  // In a real implementation, this would analyze historical data
  const days = 30;
  const trend = [];
  
  for (let i = 0; i < days; i++) {
    const date = new Date();
    date.setDate(date.getDate() - (days - i));
    
    trend.push({
      date: date.toISOString().split('T')[0],
      accuracy: Math.random() * 30 + 60, // Random between 60-90
      topicsStudied: Math.floor(Math.random() * 5) + 1
    });
  }
  
  return trend;
}
