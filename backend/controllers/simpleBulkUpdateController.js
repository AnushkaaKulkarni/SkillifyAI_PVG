import QuizAttempt from "../models/QuizAttempt.js";

// Simple bulk update without LearningPath dependency
export const bulkUpdateLearningPaths = async (req, res) => {
  try {
    const studentId = req.user._id;
    
    // Get all quiz attempts for this student
    const quizAttempts = await QuizAttempt.find({ student: studentId })
      .sort({ createdAt: -1 });
    
    if (quizAttempts.length === 0) {
      return res.json({ 
        message: "No quiz attempts found",
        updated: 0,
        totalAttempts: 0
      });
    }
    
    // Calculate basic statistics
    let totalCorrect = 0;
    let totalQuestions = 0;
    let processedQuizzes = [];
    
    // Process each quiz attempt
    for (const quizAttempt of quizAttempts) {
      const correctAnswers = quizAttempt.answers.filter((answer, index) => {
        return answer && (answer.selectedIndex === quizAttempt.questions[index].correctAnswer || 
                         answer.selectedOption === quizAttempt.questions[index].correctAnswer);
      }).length;
      
      totalCorrect += correctAnswers;
      totalQuestions += quizAttempt.questions.length;
      
      processedQuizzes.push({
        quizId: quizAttempt._id,
        score: correctAnswers,
        totalQuestions: quizAttempt.questions.length,
        accuracy: quizAttempt.questions.length > 0 ? (correctAnswers / quizAttempt.questions.length) * 100 : 0,
        attemptedAt: quizAttempt.createdAt || new Date()
      });
    }
    
    const overallAccuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
    
    res.json({ 
      message: "Quiz data processed successfully",
      totalAttempts: quizAttempts.length,
      updated: quizAttempts.length,
      overallStats: {
        totalCorrect,
        totalQuestions,
        overallAccuracy: overallAccuracy.toFixed(1)
      },
      processedQuizzes: processedQuizzes
    });
    
  } catch (error) {
    console.error("Bulk update learning paths error:", error);
    res.status(500).json({ error: "Failed to process quiz data" });
  }
};
