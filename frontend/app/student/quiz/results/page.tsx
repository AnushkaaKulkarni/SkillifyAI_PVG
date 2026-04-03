'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Download } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export default function QuizResultsPage() {
  const params = useSearchParams()
  const attemptId = params.get('attemptId')

  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const getToken = () =>
    typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''

  useEffect(() => {
    if (!attemptId) return

    const fetchResult = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/quiz/result/${attemptId}`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        })
        
        if (!res.ok) {
          throw new Error('Failed to fetch result')
        }
        
        const data = await res.json()
        setResult(data)
      } catch (err) {
        console.log('Quiz result not available, showing empty state')
        setResult(null)
      } finally {
        setLoading(false)
      }
    }

    fetchResult()
  }, [attemptId])

  if (loading) return <div className="p-8">Loading result...</div>
  if (!result) return <div className="p-8">Result not found.</div>

  const totalQuestions = Number(result.totalQuestions) || 0
  const score = Number(result.score) || 0
  const correct = Math.round((score / 100) * totalQuestions)
  const wrong = Math.max(totalQuestions - correct, 0)

  const chartData = [
    { name: 'Correct', value: correct },
    { name: 'Wrong', value: wrong },
  ]

  /* ---------------- PDF DOWNLOAD ---------------- */

  const downloadPDF = () => {
  const doc = new jsPDF()

  doc.setFontSize(16)
  doc.text('Quiz Result Report', 14, 15)

  doc.setFontSize(12)
  doc.text(`Score: ${score}%`, 14, 25)

    const tableData = Array.isArray(result.questions)
    ? result.questions.map((q: any, i: number) => [
        i + 1,
        q.question || '',
        q.options[q.correctIndex] || 'N/A',
        q.selectedIndex !== null ? q.options[q.selectedIndex] : 'Not Answered',
        q.isCorrect ? 'Correct' : 'Wrong',
      ])
    : [];

    autoTable(doc, {
      startY: 40,
      head: [['#', 'Question', 'Correct Answer', 'Your Answer', 'Result']],
      body: tableData,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [22, 163, 74] },
    })

    doc.save('quiz-result.pdf')
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-600 text-white p-6 rounded-lg shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">
              {result.quizTitle || 'Quiz Result'}
            </h1>
            <p className="text-blue-100 text-sm">
              {result.quizType === 'CUSTOM' ? 'Custom AI Quiz' : 'Scheduled Exam'} • 
              Completed on {new Date(result.submittedAt).toLocaleDateString()}
            </p>
          </div>
          <div className="text-right">
            <Badge className="bg-white text-blue-800">
              AI Evaluated
            </Badge>
          </div>
        </div>
      </div>

      {/* Score Summary */}
      <div className="text-center mb-6">
        <div className="text-6xl font-bold text-white mb-2">{percentage}%</div>
        <div className="text-blue-100 text-lg">
          {correct} / {totalQuestions} correct
        </div>
        <div className="text-blue-200 text-sm">
          Score: {score}/{totalQuestions}
        </div>
      </div>

      {/* Performance Chart */}
      <div className="bg-white p-6 rounded-lg shadow-lg">
        <h2 className="text-xl font-semibold mb-4">Performance Analysis</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#16a34a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Questions Breakdown */}
      <div className="bg-white p-6 rounded-lg shadow-lg">
        <h2 className="text-xl font-semibold mb-4">Question Review</h2>
        <div className="space-y-4">
          {result.questions && result.questions.map((q: any, i: number) => (
            <Card key={i} className={`p-4 border-2 ${
              q.isCorrect ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'
            }`}>
              <div className="pt-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <span className="text-lg font-semibold">Q{i + 1}</span>
                    <div className="text-sm text-gray-600 mt-1">
                      {q.question}
                    </div>
                  </div>
                  <div className="flex-1 text-right">
                    <div className="text-2xl font-bold mb-1">
                      {q.isCorrect ? '✅' : '❌'}
                    </div>
                    <div className="text-sm text-gray-600">
                      {q.isCorrect ? 'Correct' : 'Incorrect'}
                    </div>
                  </div>
                </div>

                {/* Options */}
                <div className="flex-1 space-y-2">
                  {q.options && q.options.map((opt: string, idx: number) => (
                    <div key={idx} className={`w-full p-2 rounded border ${
                      q.isCorrect
                        ? 'border-green-600 bg-green-50'
                        : q.selectedIndex === idx && !q.isCorrect
                        ? 'border-red-600 bg-red-50'
                        : 'border-gray-200'
                    }`}>
                      <div className="text-sm">
                        {String.fromCharCode(65 + idx)}.
                        {opt}
                      </div>
                    </div>
                  ))}
                </div>

                {/* User's Answer */}
                <div className="flex-1">
                  <div className="text-sm font-medium mb-1">Your answer:</div>
                  <div className={`p-2 rounded border ${
                    q.isCorrect
                      ? 'border-green-600 bg-green-50'
                        : q.selectedIndex === null
                        ? 'border-gray-300'
                        : q.selectedIndex !== null && !q.isCorrect
                        ? 'border-red-600 bg-red-50'
                        : 'border-gray-200'
                    }`}>
                    <div className="font-semibold">
                      {q.selectedIndex !== null ? q.options[q.selectedIndex] : 'Not answered'}
                    </div>
                  </div>
                </div>

                {/* Correct Answer */}
                <div className="flex-1">
                  <div className="text-sm font-medium mb-1">Correct answer:</div>
                  <div className={`p-2 rounded border ${
                    q.isCorrect ? 'border-green-600 bg-green-50' : 'border-gray-200'
                  }`}>
                    <div className="font-semibold">
                      {q.options && q.options[q.correctIndex] ? q.options[q.correctIndex] : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-4 justify-center">
        <Button 
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3"
          onClick={downloadPDF}
        >
          <Download className="w-4 h-4 mr-2" />
          Download PDF Report
        </Button>
        <Button 
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3"
          onClick={() => window.location.href = '/student/quiz'}
        >
          Back to Quizzes
        </Button>
      </div>
    </div>
  )
}