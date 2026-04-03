import mongoose from "mongoose";

const examSchema = new mongoose.Schema({
  title: String,
  description: String,
  subject: String,
  difficulty: String,

  faculty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  duration: Number,
  totalQuestions: Number,

  questions: [
    {
      questionId: { type: String, required: true },
      question: { type: String, required: true },
      options: { type: [String], required: true },
      correctAnswer: { type: Number, required: true },
      topic: { type: String },
    }
  ],

  status: {
    type: String,
    enum: ["DRAFT", "APPROVED", "SCHEDULED"],
    default: "DRAFT",
  },

  // ⭐⭐ PERMANENT FIX ⭐⭐
  scope: {
    type: String,
    enum: ["ALL", "SELECTED", "CLASS"],
    default: "ALL",     // 🔥 NEVER missing now
  },

  assignedStudents: {
    type: [mongoose.Schema.Types.ObjectId],
    ref: "User",
    default: [],        // 🔥 NEVER undefined
  },

  assignedClass: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Class",
  },

  semester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Semester",
  },

  scheduledAt: Date,
}, { timestamps: true });

export default mongoose.model("Exam", examSchema, { timestamps: true, index: false });