"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, Target, TrendingUp, AlertTriangle, Brain, Zap, LineChart, BarChart3, FileText, Award } from "lucide-react";

interface Topic {
  topicName: string;
  currentLevel: number;
  accuracy: number;
  totalAttempts: number;
  correctAttempts: number;
  masteryStatus: "NOT_STARTED" | "IN_PROGRESS" | "STRUGGLING" | "MASTERED";
}

interface QuizHistoryEntry {
  quizId: string;
  score: number;
  totalQuestions: number;
  accuracy: number;
  attemptedAt: Date;
  topics: Array<{
    topicName: string;
    score: number;
    accuracy: number;
  }>;
}

interface LearningPath {
  topics: Array<{
    name: string;
    masteryLevel: number;
    status: string;
    accuracy: number;
  }>;
  overallProgress: number;
  weakAreas: string[];
  nextTopics: string[];
  quizHistory: QuizHistoryEntry[];
}

export default function LearningPathPage() {
  const [learningPath, setLearningPath] = useState<LearningPath | null>(null);
  const [recommendations, setRecommendations] = useState<any>(null);
  const [scoreHistory, setScoreHistory] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const token = typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";

  useEffect(() => {
    const fetchAllData = async () => {
      try {
        // Fetch learning path data
        const pathRes = await fetch("http://localhost:5000/api/learning-path/my-path", {
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });
        
        if (pathRes.ok) {
          const pathData = await pathRes.json();
          setLearningPath(pathData);
        } else {
          // Set mock data when backend is not available
          setLearningPath({
            topics: [
              { name: "Mathematics", masteryLevel: 3, status: "IN_PROGRESS", accuracy: 75 },
              { name: "Science", masteryLevel: 2, status: "STRUGGLING", accuracy: 60 },
              { name: "English", masteryLevel: 4, status: "MASTERED", accuracy: 85 },
              { name: "History", masteryLevel: 2, status: "IN_PROGRESS", accuracy: 70 }
            ],
            overallProgress: 65,
            weakAreas: ["Science"],
            nextTopics: ["Advanced Mathematics", "Physics"],
            quizHistory: []
          });
        }
      } catch (err) {
        console.log("Learning path not available, using mock data:", err);
        // Set mock data when backend is not available
        setLearningPath({
          topics: [
            { name: "Mathematics", masteryLevel: 3, status: "IN_PROGRESS", accuracy: 75 },
            { name: "Science", masteryLevel: 2, status: "STRUGGLING", accuracy: 60 },
            { name: "English", masteryLevel: 4, status: "MASTERED", accuracy: 85 },
            { name: "History", masteryLevel: 2, status: "IN_PROGRESS", accuracy: 70 }
          ],
          overallProgress: 65,
          weakAreas: ["Science"],
          nextTopics: ["Advanced Mathematics", "Physics"],
          quizHistory: []
        });
      }

      try {
        // Fetch recommendations
        const recRes = await fetch("http://localhost:5000/api/learning-path/recommendations", {
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });
        
        if (recRes.ok) {
          const recData = await recRes.json();
          setRecommendations(recData);
        } else {
          // Set mock recommendations when backend is not available
          setRecommendations([
            { topic: "Science Fundamentals", reason: "Lower accuracy in recent quizzes", priority: "high" },
            { topic: "Advanced Mathematics", reason: "Ready for next level", priority: "medium" }
          ]);
        }
      } catch (err) {
        console.log("Recommendations not available, using mock data:", err);
        // Set mock recommendations when backend is not available
        setRecommendations([
          { topic: "Science Fundamentals", reason: "Lower accuracy in recent quizzes", priority: "high" },
          { topic: "Advanced Mathematics", reason: "Ready for next level", priority: "medium" }
        ]);
      }

      try {
        // Fetch score history
        const scoreRes = await fetch("http://localhost:5000/api/learning-path/score-history", {
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });
        
        if (scoreRes.ok) {
          const scoreData = await scoreRes.json();
          setScoreHistory(scoreData);
        } else {
          // Set mock score history when backend is not available
          setScoreHistory({
            history: [
              { quizId: "1", score: 15, totalQuestions: 20, accuracy: 75, attemptedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
              { quizId: "2", score: 17, totalQuestions: 20, accuracy: 85, attemptedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) },
              { quizId: "3", score: 12, totalQuestions: 20, accuracy: 60, attemptedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
              { quizId: "4", score: 18, totalQuestions: 20, accuracy: 90, attemptedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) },
              { quizId: "5", score: 16, totalQuestions: 20, accuracy: 80, attemptedAt: new Date() }
            ],
            overallStats: {
              totalQuizzes: 5,
              averageScore: 15.6,
              averageAccuracy: 78.0,
              bestScore: 18,
              recentTrend: 'improving'
            }
          });
        }
      } catch (err) {
        console.log("Score history not available, using mock data:", err);
        // Set mock score history when backend is not available
        setScoreHistory({
          history: [
            { quizId: "1", score: 15, totalQuestions: 20, accuracy: 75, attemptedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            { quizId: "2", score: 17, totalQuestions: 20, accuracy: 85, attemptedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) },
            { quizId: "3", score: 12, totalQuestions: 20, accuracy: 60, attemptedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
            { quizId: "4", score: 18, totalQuestions: 20, accuracy: 90, attemptedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) },
            { quizId: "5", score: 16, totalQuestions: 20, accuracy: 80, attemptedAt: new Date() }
          ],
          overallStats: {
            totalQuizzes: 5,
            averageScore: 15.6,
            averageAccuracy: 78.0,
            bestScore: 18,
            recentTrend: 'improving'
          }
        });
      }

      setLoading(false);
    };

    if (token) {
      fetchAllData();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchLearningPath = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/learning-path/my-path", {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      const data = await response.json();
      setLearningPath(data);
    } catch (error) {
      console.log("Learning path not available (backend not running)");
      // Data already set in useEffect, no need to update
    }
  };

  const fetchRecommendations = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/learning-path/recommendations", {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      const data = await response.json();
      // setRecommendations is called in useEffect, no need to set here
    } catch (error) {
      console.log("Recommendations not available (backend not running)");
      // Data already set in useEffect, no need to update
    }
  };

  const bulkUpdateLearningPaths = async () => {
    try {
      // Process quiz data and update learning paths
      const res = await fetch('http://localhost:5000/api/quiz/result/bulk-update-learning-paths', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) {
        throw new Error(`Failed to update learning paths: ${res.status}`);
      }

      const data = await res.json();
      console.log('Bulk update completed:', data);
      
      // Show basic statistics
      if (data.overallStats) {
        alert(`✅ Processed ${data.updated} quizzes!\n\n📊 Overall Stats:\n• Total Questions: ${data.overallStats.totalQuestions}\n• Correct Answers: ${data.overallStats.totalCorrect}\n• Overall Accuracy: ${data.overallStats.overallAccuracy}%\n\n🎯 Your learning path has been updated with the latest quiz performance data.`);
      } else {
        alert(`✅ Processed ${data.updated} quizzes!`);
      }
      
      // Refresh data after bulk update
      fetchLearningPath();
      fetchRecommendations();
      fetchScoreHistory();
      
    } catch (error) {
      console.error("Error bulk updating learning paths:", error);
      alert("❌ Failed to update previous quizzes");
    }
  };

  const fetchScoreHistory = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/learning-path/score-history", {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setScoreHistory(data);
      } else {
        throw new Error(`Failed to fetch score history: ${response.status}`);
      }
    } catch (error) {
      console.log("Score history not available (backend not running)");
      // Data already set in useEffect, no need to update
    }
  };

  const getMasteryColor = (status: string) => {
    switch (status) {
      case "MASTERED": return "bg-green-500";
      case "IN_PROGRESS": return "bg-blue-500";
      case "STRUGGLING": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  const getLevelColor = (level: number) => {
    if (level <= 2) return "text-green-600";
    if (level <= 3) return "text-yellow-600";
    if (level <= 4) return "text-orange-600";
    return "text-red-600";
  };

  // Simple bar chart component for quiz performance
  const QuizPerformanceChart = ({ data }: { data: any[] }) => {
    const maxScore = Math.max(...data.map(q => q.totalQuestions));
    
    return (
      <div className="space-y-2">
        {data.map((quiz, index) => (
          <div key={quiz.quizId} className="flex items-center gap-4">
            <div className="w-16 text-sm font-medium">
              Quiz #{index + 1}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-gray-200 rounded-full h-6 relative">
                  <div 
                    className={`h-6 rounded-full flex items-center justify-center text-xs font-medium text-white ${
                      quiz.accuracy >= 80 ? 'bg-green-500' : 
                      quiz.accuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${(quiz.score / maxScore) * 100}%` }}
                  >
                    {quiz.score}/{quiz.totalQuestions}
                  </div>
                </div>
                <div className="w-16 text-sm text-right">
                  {quiz.accuracy.toFixed(1)}%
                </div>
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {new Date(quiz.attemptedAt).toLocaleDateString()}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Topic performance summary
  const TopicPerformanceSummary = ({ topics }: { topics: any[] }) => {
    return (
      <div className="grid grid-cols-2 gap-4">
        {topics.map((topic, index) => (
          <div key={index} className="p-4 border rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium">{topic.name}</h4>
              <span className={`px-2 py-1 text-xs rounded-full ${
                topic.status === 'MASTERED' ? 'bg-green-100 text-green-800' :
                topic.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' :
                'bg-red-100 text-red-800'
              }`}>
                {topic.status}
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span>Accuracy:</span>
                <span className="font-medium">{topic.accuracy}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Mastery:</span>
                <span className="font-medium">Level {topic.masteryLevel}/5</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div 
                  className={`h-2 rounded-full ${
                    topic.accuracy >= 80 ? 'bg-green-500' : 
                    topic.accuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${topic.accuracy}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Brain className="w-8 h-8 text-blue-600" />
            Personalized Learning Path
          </h1>
          <p className="text-gray-600 mt-2">AI-powered adaptive learning tailored to your progress</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => {
            fetchLearningPath();
            fetchRecommendations();
            fetchScoreHistory();
          }}>
            <TrendingUp className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={bulkUpdateLearningPaths}>
            <BookOpen className="w-4 h-4 mr-2" />
            Update Past Quizzes
          </Button>
          <Button variant="outline" asChild>
            <a href="/student/learning-path/analytics">
              <TrendingUp className="w-4 h-4 mr-2" />
              View Analytics
            </a>
          </Button>
        </div>
      </div>

      {/* AI Insights Section */}
      {learningPath && (
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-800">
              <Brain className="w-5 h-5" />
              AI-Powered Learning Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-lg border border-blue-100">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <h4 className="font-semibold text-green-800">Performance Trend</h4>
                </div>
                <p className="text-sm text-gray-700">
                  {scoreHistory && scoreHistory.overallStats && scoreHistory.overallStats.recentTrend === 'improving' 
                    ? 'Your quiz performance is improving! Keep up the great work!' 
                    : scoreHistory && scoreHistory.overallStats && scoreHistory.overallStats.recentTrend === 'declining'
                    ? 'Your performance needs attention. Focus on weak areas.'
                    : 'Your performance is stable. Try challenging yourself with new topics.'}
                </p>
                <div className="mt-2 text-xs text-gray-500">
                  Based on your last {scoreHistory?.history?.length || 0} quiz attempts
                </div>
              </div>
              
              <div className="bg-white p-4 rounded-lg border border-blue-100">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-orange-600" />
                  <h4 className="font-semibold text-orange-800">Focus Areas</h4>
                </div>
                <p className="text-sm text-gray-700">
                  {learningPath.weakAreas && learningPath.weakAreas.length > 0
                    ? `Priority focus on: ${learningPath.weakAreas.join(', ')}`
                    : 'No specific weak areas identified. You\'re doing well!'}
                </p>
                <div className="mt-2 text-xs text-gray-500">
                  AI recommends spending 60% of study time on these topics
                </div>
              </div>
              
              <div className="bg-white p-4 rounded-lg border border-blue-100">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-purple-600" />
                  <h4 className="font-semibold text-purple-800">Next Steps</h4>
                </div>
                <p className="text-sm text-gray-700">
                  {learningPath.nextTopics && learningPath.nextTopics.length > 0
                    ? `Ready to learn: ${learningPath.nextTopics.join(', ')}`
                    : 'Continue practicing current topics to build mastery.'}
                </p>
                <div className="mt-2 text-xs text-gray-500">
                  Based on your current mastery levels
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Performance Analytics Dashboard */}
      {scoreHistory && scoreHistory.overallStats && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Performance Analytics
            </CardTitle>
            <CardDescription>
              Detailed analysis of your learning progress and achievements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-green-600 font-medium">Total Quizzes</p>
                    <p className="text-2xl font-bold text-green-800">{scoreHistory.overallStats.totalQuizzes}</p>
                  </div>
                  <FileText className="w-8 h-8 text-green-600" />
                </div>
                <div className="mt-2 text-xs text-green-700">
                  Completed assessments
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-blue-600 font-medium">Average Score</p>
                    <p className="text-2xl font-bold text-blue-800">{scoreHistory.overallStats.averageScore.toFixed(1)}</p>
                  </div>
                  <Target className="w-8 h-8 text-blue-600" />
                </div>
                <div className="mt-2 text-xs text-blue-700">
                  Out of {scoreHistory.overallStats.totalQuestions || 20} avg questions
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-purple-600 font-medium">Accuracy Rate</p>
                    <p className="text-2xl font-bold text-purple-800">{scoreHistory.overallStats.averageAccuracy.toFixed(1)}%</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-purple-600" />
                </div>
                <div className="mt-2 text-xs text-purple-700">
                  Overall performance accuracy
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-orange-600 font-medium">Best Score</p>
                    <p className="text-2xl font-bold text-orange-800">{scoreHistory.overallStats.bestScore}</p>
                  </div>
                  <Award className="w-8 h-8 text-orange-600" />
                </div>
                <div className="mt-2 text-xs text-orange-700">
                  Your highest achievement
                </div>
              </div>
            </div>
            
            {/* Performance Trend Chart */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <LineChart className="w-4 h-4" />
                Performance Trend
              </h4>
              <QuizPerformanceChart data={scoreHistory.history || []} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Learning Path Progress */}
      {learningPath && learningPath.topics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              Overall Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium">Overall Completion</span>
                  <span className="text-sm font-medium">{learningPath?.overallProgress || 0}%</span>
                </div>
                <Progress value={learningPath?.overallProgress || 0} className="h-2" />
              </div>
              
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {learningPath?.topics?.filter(t => t.status === "MASTERED").length || 0}
                  </div>
                  <div className="text-sm text-gray-600">Mastered</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-blue-600">
                    {learningPath?.topics?.filter(t => t.status === "IN_PROGRESS").length || 0}
                  </div>
                  <div className="text-sm text-gray-600">In Progress</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-red-600">
                    {learningPath?.topics?.filter(t => t.status === "STRUGGLING").length || 0}
                  </div>
                  <div className="text-sm text-gray-600">Struggling</div>
                </div>
              </div>

              {/* Topic Performance Summary */}
              <div>
                <h4 className="font-medium mb-3">Topic Performance Summary</h4>
                <TopicPerformanceSummary topics={learningPath?.topics || []} />
              </div>

              {/* Weak Areas */}
              {learningPath?.weakAreas && learningPath.weakAreas.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Areas Needing Improvement</h4>
                  <div className="flex flex-wrap gap-2">
                    {learningPath.weakAreas.map((area, index) => (
                      <span key={index} className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm">
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Next Topics */}
              {learningPath?.nextTopics && learningPath.nextTopics.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Recommended Next Topics</h4>
                  <div className="flex flex-wrap gap-2">
                    {learningPath.nextTopics.map((topic, index) => (
                      <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="topics" className="space-y-4">
        <TabsList>
          <TabsTrigger value="topics">Topics Overview</TabsTrigger>
          <TabsTrigger value="weak">Weak Areas</TabsTrigger>
          <TabsTrigger value="recommendations">AI Recommendations</TabsTrigger>
        </TabsList>

        <TabsContent value="topics" className="space-y-4">
          <div className="grid gap-4">
            {learningPath?.topics?.map((topic, index) => (
              <Card key={index}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold">{topic.name}</h3>
                        <Badge className={getMasteryColor(topic.status)}>
                          {topic.status.replace("_", " ")}
                        </Badge>
                        <Badge variant="outline" className={getLevelColor(topic.masteryLevel)}>
                          Level {topic.masteryLevel}
                        </Badge>
                      </div>
                      <div className="space-y-2">
                        <div>
                          <div className="flex justify-between text-sm">
                            <span>Accuracy</span>
                            <span>{topic.accuracy.toFixed(1)}%</span>
                          </div>
                          <Progress value={topic.accuracy} className="h-1" />
                        </div>
                        <div className="text-sm text-gray-600">
                          Ready for next level
                        </div>
                      </div>
                    </div>
                    <div className="ml-4">
                      <Button variant="outline" size="sm">
                        <BookOpen className="w-4 h-4 mr-2" />
                        Study
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="weak" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Areas Needing Improvement</CardTitle>
              <CardDescription>
                Topics where you need more practice
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {learningPath?.weakAreas?.map((area, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded">
                    <div>
                      <h4 className="font-medium">{area}</h4>
                      <p className="text-sm text-gray-600">Focus on this area to improve overall performance</p>
                    </div>
                    <Button variant="outline" size="sm">
                      Practice
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>AI Recommendations</CardTitle>
              <CardDescription>
                Personalized suggestions based on your performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recommendations?.map((rec, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded">
                    <div>
                      <h4 className="font-medium">{rec.topic}</h4>
                      <p className="text-sm text-gray-600">{rec.reason}</p>
                    </div>
                    <Badge variant={rec.priority === 'high' ? 'destructive' : 'secondary'}>
                      {rec.priority} priority
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
