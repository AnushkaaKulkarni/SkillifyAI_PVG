import QuizAttempt from "../models/QuizAttempt.js";
import LearningPath from "../models/LearningPath.js";

// Helper functions
function getQuestionDifficulty(question) {
  if (question.question.length > 200) return 4;
  if (question.options && question.options.length > 4) return 3;
  return 3;
}

function detectTopicFromQuestion(question) {
  const lowerQuestion = question.toLowerCase();
  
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
  
  return 'Mathematics';
}

// Update all existing quiz attempts to learning paths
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
      const alreadyProcessed = learningPath.quizHistory.some(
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
    if (learningPath.quizHistory.length > 20) {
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
