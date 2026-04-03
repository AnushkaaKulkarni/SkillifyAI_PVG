import QuizAttempt from "../models/QuizAttempt.js";
import { getAIResponse } from "../services/aiService.js";

// Generate adaptive quiz questions
export const generateAdaptiveQuiz = async (req, res) => {
  try {
    const { topic, questionCount = 10, baseDifficulty = 3 } = req.body;
    const studentId = req.user._id;

    // Get student's past performance
    const pastAttempts = await QuizAttempt.find({ 
      student: studentId,
      "questions.topic": topic 
    }).sort({ createdAt: -1 }).limit(10);

    // Calculate average accuracy for this topic
    let topicAccuracy = 50; // Default
    if (pastAttempts.length > 0) {
      let totalCorrect = 0;
      let totalQuestions = 0;
      
      pastAttempts.forEach(attempt => {
        attempt.questions.forEach((question, idx) => {
          if (question.topic === topic) {
            totalQuestions++;
            const answer = attempt.answers[idx];
            if (answer && answer.selectedIndex === question.correctAnswer) {
              totalCorrect++;
            }
          }
        });
      });
      
      topicAccuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 50;
    }

    // Determine starting difficulty based on performance
    let startingDifficulty = baseDifficulty;
    if (topicAccuracy >= 80) startingDifficulty = Math.min(5, baseDifficulty + 1);
    else if (topicAccuracy >= 60) startingDifficulty = baseDifficulty;
    else if (topicAccuracy >= 40) startingDifficulty = Math.max(1, baseDifficulty - 0.5);
    else startingDifficulty = Math.max(1, baseDifficulty - 1);

    // Generate questions using AI
    const prompt = `Generate ${questionCount} adaptive quiz questions for topic "${topic}".
    
    Student's current accuracy in this topic: ${topicAccuracy.toFixed(1)}%
    Starting difficulty level: ${startingDifficulty.toFixed(1)}/5
    
    Create questions with varying difficulty:
    - 30% at difficulty ${Math.max(1, startingDifficulty - 0.5).toFixed(1)}
    - 40% at difficulty ${startingDifficulty.toFixed(1)}
    - 30% at difficulty ${Math.min(5, startingDifficulty + 0.5).toFixed(1)}
    
    Format as JSON array:
    [
      {
        "question": "...",
        "options": ["A", "B", "C", "D"],
        "correctAnswer": 0,
        "difficulty": 3.2,
        "topic": "${topic}",
        "explanation": "..."
      }
    ]
    
    Make questions challenging but fair. Include explanations for learning purposes.`;

    const aiResponse = await getAIResponse(prompt);
    
    let questions;
    try {
      // Try to parse AI response as JSON
      questions = JSON.parse(aiResponse);
    } catch (parseError) {
      // Fallback: generate basic questions
      questions = generateFallbackQuestions(topic, questionCount, startingDifficulty);
    }

    // Ensure we have the right number of questions
    if (!Array.isArray(questions) || questions.length < questionCount) {
      questions = generateFallbackQuestions(topic, questionCount, startingDifficulty);
    }

    res.json({
      success: true,
      questions: questions.slice(0, questionCount),
      adaptiveConfig: {
        topicAccuracy,
        startingDifficulty,
        adaptiveEnabled: true,
        questionCount: questions.length
      }
    });

  } catch (error) {
    console.error("Generate adaptive quiz error:", error);
    res.status(500).json({ 
      error: "Failed to generate adaptive quiz",
      fallback: generateFallbackQuestions(req.body?.topic || "General", 10, 3)
    });
  }
};

// Fallback question generator
function generateFallbackQuestions(topic, count, difficulty) {
  const templates = [
    {
      question: `What is the primary concept of ${topic}?`,
      options: ["Concept A", "Concept B", "Concept C", "Concept D"],
      correctAnswer: 0
    },
    {
      question: `Which statement best describes ${topic}?`,
      options: ["Statement 1", "Statement 2", "Statement 3", "Statement 4"],
      correctAnswer: 1
    },
    {
      question: `How would you apply ${topic} in practice?`,
      options: ["Method 1", "Method 2", "Method 3", "Method 4"],
      correctAnswer: 2
    }
  ];

  const questions = [];
  for (let i = 0; i < Math.min(count, templates.length); i++) {
    questions.push({
      ...templates[i],
      questionId: `${topic}_fallback_${i}`,
      difficulty: difficulty + (Math.random() - 0.5),
      topic: topic,
      explanation: `This is a fallback question for ${topic}`
    });
  }

  return questions;
}

// Update learning path after adaptive quiz
export const updateAdaptiveLearning = async (req, res) => {
  try {
    const { quizAttemptId, adaptiveData } = req.body;
    const studentId = req.user._id;

    const quizAttempt = await QuizAttempt.findById(quizAttemptId);
    if (!quizAttempt || quizAttempt.student.toString() !== studentId) {
      return res.status(404).json({ error: "Quiz attempt not found" });
    }

    // Update learning path with adaptive insights
    const { getAIResponse } = await import("../services/aiService.js");
    
    const performanceSummary = adaptiveData.performanceHistory.map((correct, idx) => 
      `Question ${idx + 1}: ${correct ? 'Correct' : 'Incorrect'} (Difficulty: ${adaptiveData.difficultyChanges[idx]?.difficulty || 3})`
    ).join('\n');

    const analysisPrompt = `Analyze this student's adaptive quiz performance:
    
${performanceSummary}

Final accuracy: ${adaptiveData.accuracy.toFixed(1)}%
Difficulty progression: ${adaptiveData.difficultyChanges.map(d => d.difficulty).join(' → ')}

Provide:
1. Key strengths identified
2. Areas needing improvement
3. Recommended next difficulty level
4. Specific study suggestions
5. Confidence level assessment (1-5)`;

    const aiAnalysis = await getAIResponse(analysisPrompt);

    res.json({
      success: true,
      adaptiveInsights: {
        performanceSummary,
        aiAnalysis,
        recommendedDifficulty: adaptiveData.currentDifficulty,
        adaptiveEffectiveness: adaptiveData.adaptiveEnabled
      }
    });

  } catch (error) {
    console.error("Update adaptive learning error:", error);
    res.status(500).json({ error: "Failed to update adaptive learning" });
  }
};
