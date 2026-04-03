import { useState, useCallback, useRef } from 'react'

interface Question {
  questionId: string
  question: string
  options: string[]
  correctAnswer: number
  difficulty: number // 1-5 scale
  topic: string
  [key: string]: any // Allow additional properties
}

interface AdaptiveQuizState {
  questions: Question[]
  currentQuestion: number
  selectedAnswers: (number | null)[]
  currentDifficulty: number
  performanceHistory: boolean[]
  adaptiveEnabled: boolean
}

export function useAdaptiveQuiz(initialQuestions: Question[], initialDifficulty = 3) {
  const [state, setState] = useState<AdaptiveQuizState>({
    questions: initialQuestions,
    currentQuestion: 0,
    selectedAnswers: new Array(initialQuestions.length).fill(null),
    currentDifficulty: initialDifficulty,
    performanceHistory: [],
    adaptiveEnabled: true
  })

  const difficultyPoolRef = useRef<Question[]>([])
  const usedQuestionsRef = useRef<Set<string>>(new Set())

  // Initialize difficulty pools
  useState(() => {
    const easyQuestions = initialQuestions.filter(q => q.difficulty <= 2)
    const mediumQuestions = initialQuestions.filter(q => q.difficulty > 2 && q.difficulty <= 3.5)
    const hardQuestions = initialQuestions.filter(q => q.difficulty > 3.5)
    
    difficultyPoolRef.current = [...easyQuestions, ...mediumQuestions, ...hardQuestions]
  })

  // Adaptive difficulty algorithm
  const calculateNextDifficulty = useCallback((
    wasCorrect: boolean, 
    currentDifficulty: number, 
    streak: number
  ): number => {
    if (!state.adaptiveEnabled) return currentDifficulty

    let newDifficulty = currentDifficulty

    if (wasCorrect) {
      // Correct answer: increase difficulty
      if (streak >= 3) {
        newDifficulty = Math.min(5, currentDifficulty + 0.5) // Big jump for streak
      } else {
        newDifficulty = Math.min(5, currentDifficulty + 0.2) // Small increase
      }
    } else {
      // Wrong answer: decrease difficulty
      newDifficulty = Math.max(1, currentDifficulty - 0.3)
    }

    // Add some randomness to keep it interesting
    const randomFactor = (Math.random() - 0.5) * 0.2
    newDifficulty = Math.max(1, Math.min(5, newDifficulty + randomFactor))

    return Number(newDifficulty.toFixed(1))
  }, [state.adaptiveEnabled])

  // Get next question based on difficulty
  const getNextAdaptiveQuestion = useCallback((
    targetDifficulty: number,
    topic?: string
  ): Question | null => {
    const availableQuestions = difficultyPoolRef.current.filter(q => 
      !usedQuestionsRef.current.has(q.questionId) &&
      Math.abs(q.difficulty - targetDifficulty) <= 0.5 &&
      (!topic || q.topic === topic)
    )

    if (availableQuestions.length === 0) {
      // Fallback: get closest difficulty
      const fallback = difficultyPoolRef.current.find(q => 
        !usedQuestionsRef.current.has(q.questionId)
      )
      return fallback || null
    }

    // Prefer questions closer to target difficulty
    availableQuestions.sort((a, b) => 
      Math.abs(a.difficulty - targetDifficulty) - Math.abs(b.difficulty - targetDifficulty)
    )

    return availableQuestions[0]
  }, [])

  // Select answer with adaptive logic
  const selectAnswer = useCallback((answerIndex: number) => {
    const currentQ = state.questions[state.currentQuestion]
    if (!currentQ) return

    const wasCorrect = answerIndex === currentQ.correctAnswer
    const newSelectedAnswers = [...state.selectedAnswers]
    newSelectedAnswers[state.currentQuestion] = answerIndex

    const newPerformanceHistory = [...state.performanceHistory, wasCorrect]
    const currentStreak = newPerformanceHistory.slice(-3).filter(Boolean).length

    // Calculate next difficulty
    const nextDifficulty = calculateNextDifficulty(
      wasCorrect, 
      state.currentDifficulty, 
      currentStreak
    )

    // Get next adaptive question
    const nextQuestion = getNextAdaptiveQuestion(
      nextDifficulty, 
      currentQ.topic
    )

    // Update state
    setState(prev => ({
      ...prev,
      selectedAnswers: newSelectedAnswers,
      performanceHistory: newPerformanceHistory,
      currentDifficulty: nextDifficulty,
      // Replace next question with adaptive one if available
      questions: nextQuestion && state.currentQuestion + 1 < prev.questions.length
        ? prev.questions.map((q, idx) => 
            idx === state.currentQuestion + 1 ? nextQuestion : q
          )
        : prev.questions
    }))

    // Mark question as used
    if (currentQ) {
      usedQuestionsRef.current.add(currentQ.questionId)
    }

    return {
      wasCorrect,
      nextDifficulty,
      currentStreak,
      adaptiveAdjustment: nextDifficulty - state.currentDifficulty
    }
  }, [state, calculateNextDifficulty, getNextAdaptiveQuestion])

  // Navigate to next question
  const nextQuestion = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentQuestion: Math.min(prev.currentQuestion + 1, prev.questions.length - 1)
    }))
  }, [])

  // Previous question
  const previousQuestion = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentQuestion: Math.max(prev.currentQuestion - 1, 0)
    }))
  }, [])

  // Toggle adaptive mode
  const toggleAdaptive = useCallback(() => {
    setState(prev => ({
      ...prev,
      adaptiveEnabled: !prev.adaptiveEnabled
    }))
  }, [])

  // Get current question info
  const currentQuestion = state.questions[state.currentQuestion]
  const progress = ((state.currentQuestion + 1) / state.questions.length) * 100
  const correctCount = state.performanceHistory.filter(Boolean).length
  const accuracy = state.performanceHistory.length > 0 
    ? (correctCount / state.performanceHistory.length) * 100 
    : 0

  return {
    // State
    currentQuestion,
    questions: state.questions,
    selectedAnswers: state.selectedAnswers,
    currentDifficulty: state.currentDifficulty,
    adaptiveEnabled: state.adaptiveEnabled,
    progress,
    accuracy,
    correctCount,
    
    // Actions
    selectAnswer,
    nextQuestion,
    previousQuestion,
    toggleAdaptive,
    
    // Analytics
    performanceHistory: state.performanceHistory,
    streak: state.performanceHistory.slice(-3).filter(Boolean).length,
    difficultyChanges: state.performanceHistory.map((correct, idx) => ({
      question: idx + 1,
      wasCorrect: correct,
      difficulty: state.currentDifficulty
    }))
  }
}
