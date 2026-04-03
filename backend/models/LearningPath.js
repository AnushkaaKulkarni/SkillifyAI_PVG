import mongoose from "mongoose";

const learningPathSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  
  topics: [{
    topicName: {
      type: String,
      required: true,
    },
    
    currentLevel: {
      type: Number,
      default: 1, // 1-5 difficulty scale
      min: 1,
      max: 5,
    },
    
    targetLevel: {
      type: Number,
      default: 3, // Target proficiency level
      min: 1,
      max: 5,
    },
    
    accuracy: {
      type: Number,
      default: 0, // Percentage accuracy
      min: 0,
      max: 100,
    },
    
    totalAttempts: {
      type: Number,
      default: 0,
    },
    
    correctAttempts: {
      type: Number,
      default: 0,
    },
    
    lastAttempted: {
      type: Date,
    },
    
    masteryStatus: {
      type: String,
      enum: ["NOT_STARTED", "IN_PROGRESS", "STRUGGLING", "MASTERED"],
      default: "NOT_STARTED",
    },
    
    recommendedMaterials: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Material",
    }],
  }],
  
  overallProgress: {
    type: Number,
    default: 0, // Overall completion percentage
    min: 0,
    max: 100,
  },
  
  adaptiveSettings: {
    difficultyAdjustmentRate: {
      type: Number,
      default: 0.1, // How quickly to adjust difficulty
    },
    weakAreaThreshold: {
      type: Number,
      default: 60, // Below this is considered weak area
    },
    masteryThreshold: {
      type: Number,
      default: 85, // Above this is considered mastered
    },
  },
  
  // Track quiz history for persistent scoring
  quizHistory: [{
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "QuizAttempt",
    },
    score: {
      type: Number,
      required: true,
    },
    totalQuestions: {
      type: Number,
      required: true,
    },
    accuracy: {
      type: Number,
      required: true,
    },
    topics: [{
      topicName: String,
      score: Number,
      accuracy: Number,
    }],
    attemptedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  
  lastUpdated: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Index for efficient queries
learningPathSchema.index({ student: 1 });

// Method to update topic performance
learningPathSchema.methods.updateTopicPerformance = function(topicName, isCorrect, questionDifficulty = 3) {
  const topic = this.topics.find(t => t.topicName === topicName);
  
  if (!topic) {
    // Create new topic if doesn't exist
    this.topics.push({
      topicName,
      currentLevel: questionDifficulty,
      totalAttempts: 1,
      correctAttempts: isCorrect ? 1 : 0,
      accuracy: isCorrect ? 100 : 0,
      lastAttempted: new Date(),
      masteryStatus: isCorrect ? "IN_PROGRESS" : "STRUGGLING"
    });
  } else {
    // Update existing topic
    topic.totalAttempts += 1;
    if (isCorrect) topic.correctAttempts += 1;
    topic.accuracy = (topic.correctAttempts / topic.totalAttempts) * 100;
    topic.lastAttempted = new Date();
    
    // Adjust difficulty based on performance
    if (isCorrect && topic.currentLevel < 5) {
      topic.currentLevel += this.adaptiveSettings.difficultyAdjustmentRate;
    } else if (!isCorrect && topic.currentLevel > 1) {
      topic.currentLevel -= this.adaptiveSettings.difficultyAdjustmentRate;
    }
    
    // Update mastery status
    if (topic.accuracy >= this.adaptiveSettings.masteryThreshold) {
      topic.masteryStatus = "MASTERED";
    } else if (topic.accuracy < this.adaptiveSettings.weakAreaThreshold) {
      topic.masteryStatus = "STRUGGLING";
    } else {
      topic.masteryStatus = "IN_PROGRESS";
    }
  }
  
  // Update overall progress
  this.calculateOverallProgress();
  this.lastUpdated = new Date();
};

// Method to calculate overall progress
learningPathSchema.methods.calculateOverallProgress = function() {
  if (this.topics.length === 0) {
    this.overallProgress = 0;
    return;
  }
  
  const masteredTopics = this.topics.filter(t => t.masteryStatus === "MASTERED").length;
  this.overallProgress = (masteredTopics / this.topics.length) * 100;
};

// Method to get weak areas
learningPathSchema.methods.getWeakAreas = function() {
  return this.topics.filter(topic => 
    topic.masteryStatus === "STRUGGLING" || 
    topic.accuracy < this.adaptiveSettings.weakAreaThreshold
  );
};

// Method to get recommended next topics
learningPathSchema.methods.getNextRecommendedTopics = function() {
  return this.topics
    .filter(topic => topic.masteryStatus !== "MASTERED")
    .sort((a, b) => a.accuracy - b.accuracy) // Prioritize weak areas
    .slice(0, 3); // Return top 3 recommendations
};

export default mongoose.model("LearningPath", learningPathSchema);
