import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../App';
import Sidebar from '../components/Sidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Trophy, Target, Zap, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const DashboardPage = ({ user, onLogout }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API}/dashboard`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setDashboardData(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex">
        <Sidebar user={user} onLogout={onLogout} activePage="dashboard" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-white text-xl">Loading dashboard...</div>
        </div>
      </div>
    );
  }

  const currentXP = dashboardData?.user?.xp || 0;
  const currentLevel = dashboardData?.user?.level || 1;
  const xpForNextLevel = currentLevel * 100;
  const xpProgress = (currentXP % 100);
  const xpPercentage = (xpProgress / 100) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex">
      <Sidebar user={user} onLogout={onLogout} activePage="dashboard" />

      <div className="flex-1 p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto space-y-8 animate-fade-in" data-testid="dashboard-content">
          {/* Header */}
          <div>
            <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
              Your Progress Dashboard
            </h1>
            <p className="text-lg text-blue-200">Track your learning journey and achievements</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700" data-testid="level-card">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-yellow-500/20 to-orange-600/20 rounded-lg flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-yellow-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Current Level</p>
                    <p className="text-2xl font-bold text-white">{currentLevel}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700" data-testid="xp-card">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500/20 to-pink-600/20 rounded-lg flex items-center justify-center">
                    <Zap className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Total XP</p>
                    <p className="text-2xl font-bold text-white">{currentXP}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700" data-testid="streak-card">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500/20 to-red-600/20 rounded-lg flex items-center justify-center">
                    <Target className="w-6 h-6 text-orange-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Streak</p>
                    <p className="text-2xl font-bold text-white">{dashboardData?.user?.streak || 0} days</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700" data-testid="quizzes-card">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-cyan-600/20 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Quizzes Completed</p>
                    <p className="text-2xl font-bold text-white">{dashboardData?.stats?.total_quizzes || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* XP Progress Bar */}
          <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700" data-testid="xp-progress-card">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                  Level Progress
                </h3>
                <span className="text-sm text-slate-400">
                  {xpProgress} / 100 XP to Level {currentLevel + 1}
                </span>
              </div>
              <div className="w-full h-4 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-pink-600 xp-bar-fill"
                  style={{ width: `${xpPercentage}%` }}
                ></div>
              </div>
            </CardContent>
          </Card>

          {/* Performance Chart */}
          {dashboardData?.graph_data && dashboardData.graph_data.length > 0 && (
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700" data-testid="performance-chart">
              <CardContent className="p-6 space-y-4">
                <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                  Quiz Performance
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={dashboardData.graph_data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="quiz" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#8b5cf6"
                      strokeWidth={3}
                      dot={{ fill: '#8b5cf6', r: 5 }}
                      activeDot={{ r: 7 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Recent Quiz Attempts */}
          {dashboardData?.quiz_attempts && dashboardData.quiz_attempts.length > 0 && (
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700" data-testid="recent-quizzes">
              <CardContent className="p-6 space-y-4">
                <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                  Recent Quiz Attempts
                </h3>
                <div className="space-y-3">
                  {dashboardData.quiz_attempts.map((attempt, index) => {
                    const percentage = (attempt.score / attempt.total_questions) * 100;
                    return (
                      <div
                        key={attempt.id}
                        data-testid={`quiz-attempt-${index}`}
                        className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 flex items-center justify-between"
                      >
                        <div>
                          <h4 className="text-white font-semibold">{attempt.quiz_title}</h4>
                          <p className="text-sm text-slate-400">
                            {new Date(attempt.completed_at).toLocaleDateString()} at{' '}
                            {new Date(attempt.completed_at).toLocaleTimeString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-purple-400">{percentage.toFixed(0)}%</p>
                          <p className="text-sm text-slate-400">
                            {attempt.score}/{attempt.total_questions} correct
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Average Score */}
          {dashboardData?.stats?.avg_score > 0 && (
            <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700">
              <CardContent className="p-6 text-center">
                <p className="text-sm text-slate-400 mb-2">Average Score</p>
                <p className="text-4xl font-bold text-white">{dashboardData.stats.avg_score}%</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;