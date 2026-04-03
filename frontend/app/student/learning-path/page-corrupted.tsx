"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, Target, TrendingUp, AlertTriangle, Brain, Zap, LineChart } from "lucide-react";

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

  const token = typeof window !== "undefined" ? localStorage.getItem("token") || "";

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
          throw new Error(`Failed to fetch learning path: ${pathRes.status}`);
        }
      } catch (err) {
        console.log("Learning path not available:", err);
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
          throw new Error(`Failed to fetch recommendations: ${recRes.status}`);
        }
      } catch (err) {
        console.log("Recommendations not available:", err);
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
          throw new Error(`Failed to fetch score history: ${scoreRes.status}`);
        }
      } catch (err) {
        console.log("Score history not available:", err);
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
      setRecommendations(data);
    } catch (error) {
      console.log("Recommendations not available (backend not running)");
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
      const data = await response.json();
      setScoreHistory(data);
    } catch (error) {
      console.log("Score history not available (backend not running)");
    }
  };

  const bulkUpdateLearningPaths = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/quiz/result/bulk-update-learning-paths', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await res.json();
      console.log('Bulk update completed:', data);
      
      if (data.overallStats) {
        alert(`✅ Processed ${data.updated} quizzes!\n\n📊 Overall Stats:\n• Total Questions: ${data.overallStats.totalQuestions}\n• Correct Answers: ${data.overallStats.totalCorrect}\n• Overall Accuracy: ${data.overallStats.overallAccuracy}%\n\n🎯 Your learning path has been updated with the latest quiz performance data.`);
      } else {
        alert(`✅ Processed ${data.updated} quizzes!`);
      }
      
      fetchLearningPath();
      fetchRecommendations();
      fetchScoreHistory();
    } catch (error) {
      console.error("Error bulk updating learning paths:", error);
      alert("❌ Failed to update previous quizzes");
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

      {/* AI Recommendations */}
      {recommendations && recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5" />
              AI Recommendations
            </CardTitle>
            <CardDescription>
              Personalized suggestions based on your performance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recommendations.map((rec: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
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
      )}
    </div>
  );
}
