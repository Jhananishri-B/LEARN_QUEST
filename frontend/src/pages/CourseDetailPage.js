import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import Sidebar from '../components/Sidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, Play, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';

const CourseDetailPage = ({ user, onLogout }) => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [mode, setMode] = useState(null); // 'learn' or 'quiz'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCourseData();
  }, [courseId]);

  const fetchCourseData = async () => {
    try {
      const [courseRes, quizzesRes] = await Promise.all([
        axios.get(`${API}/courses/${courseId}`),
        axios.get(`${API}/quizzes/course/${courseId}`)
      ]);
      setCourse(courseRes.data);
      setQuizzes(quizzesRes.data);
    } catch (error) {
      toast.error('Failed to load course details');
    } finally {
      setLoading(false);
    }
  };

  const handleModuleClick = (moduleId) => {
    navigate(`/learn/${moduleId}`);
  };

  const handleQuizClick = (quizId) => {
    navigate(`/quiz/${quizId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex">
        <Sidebar user={user} onLogout={onLogout} activePage="courses" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-white text-xl">Loading course...</div>
        </div>
      </div>
    );
  }

  if (!mode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex">
        <Sidebar user={user} onLogout={onLogout} activePage="courses" />

        <div className="flex-1 p-8 overflow-y-auto">
          <div className="max-w-4xl mx-auto space-y-8 animate-fade-in" data-testid="course-mode-selection">
            {/* Course Header */}
            <div>
              <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
                {course?.name}
              </h1>
              <p className="text-lg text-blue-200">{course?.description}</p>
            </div>

            {/* Mode Selection */}
            <div className="grid md:grid-cols-2 gap-6">
              <Card
                data-testid="learning-mode-card"
                onClick={() => setMode('learn')}
                className="bg-slate-900/50 backdrop-blur-xl border-slate-700 hover:border-blue-500 cursor-pointer group"
              >
                <CardContent className="p-8 text-center space-y-4">
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-500/20 to-cyan-600/20 rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                    <BookOpen className="w-10 h-10 text-blue-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                    Learning Mode
                  </h2>
                  <p className="text-slate-400">
                    Explore modules and master concepts at your own pace
                  </p>
                  <div className="pt-4">
                    <span className="text-sm text-blue-400 font-semibold">
                      {course?.modules?.length || 0} modules available
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card
                data-testid="quiz-mode-card"
                onClick={() => setMode('quiz')}
                className="bg-slate-900/50 backdrop-blur-xl border-slate-700 hover:border-purple-500 cursor-pointer group"
              >
                <CardContent className="p-8 text-center space-y-4">
                  <div className="w-20 h-20 bg-gradient-to-br from-purple-500/20 to-pink-600/20 rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                    <Play className="w-10 h-10 text-purple-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                    Practice Quiz
                  </h2>
                  <p className="text-slate-400">
                    Test your knowledge and earn XP through challenges
                  </p>
                  <div className="pt-4">
                    <span className="text-sm text-purple-400 font-semibold">
                      {quizzes.length} quizzes available
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'learn') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex">
        <Sidebar user={user} onLogout={onLogout} activePage="courses" />

        <div className="flex-1 p-8 overflow-y-auto">
          <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
            <div>
              <Button
                data-testid="back-to-modes-button"
                onClick={() => setMode(null)}
                className="mb-4 bg-slate-800 hover:bg-slate-700 text-white"
              >
                ← Back
              </Button>
              <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
                {course.name} - Learning Modules
              </h1>
            </div>

            <div className="space-y-4" data-testid="modules-list">
              {course.modules?.map((module, index) => (
                <Card
                  key={module.id}
                  data-testid={`module-${index + 1}`}
                  onClick={() => handleModuleClick(module.id)}
                  className="bg-slate-900/50 backdrop-blur-xl border-slate-700 hover:border-blue-500 cursor-pointer group"
                >
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-cyan-600/20 rounded-lg flex items-center justify-center">
                          <span className="text-xl font-bold text-blue-400">{module.module_number}</span>
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                            {module.title}
                          </h3>
                          <p className="text-sm text-slate-400">{module.subtopics?.length || 0} subtopics</p>
                        </div>
                      </div>
                      <ChevronRight className="w-6 h-6 text-blue-400 group-hover:translate-x-2 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'quiz') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex">
        <Sidebar user={user} onLogout={onLogout} activePage="courses" />

        <div className="flex-1 p-8 overflow-y-auto">
          <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
            <div>
              <Button
                data-testid="back-to-modes-button"
                onClick={() => setMode(null)}
                className="mb-4 bg-slate-800 hover:bg-slate-700 text-white"
              >
                ← Back
              </Button>
              <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
                {course.name} - Practice Quizzes
              </h1>
            </div>

            <div className="space-y-4" data-testid="quizzes-list">
              {quizzes.map((quiz) => (
                <Card
                  key={quiz.id}
                  data-testid={`quiz-${quiz.title.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => handleQuizClick(quiz.id)}
                  className="bg-slate-900/50 backdrop-blur-xl border-slate-700 hover:border-purple-500 cursor-pointer group"
                >
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-purple-500/20 to-pink-600/20 rounded-lg flex items-center justify-center">
                          <Play className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                            {quiz.title}
                          </h3>
                          <div className="flex items-center gap-4 mt-1 text-sm text-slate-400">
                            <span>{quiz.total_questions} questions</span>
                            <span>•</span>
                            <span>{quiz.time_limit} minutes</span>
                            <span>•</span>
                            <span className="text-purple-400 font-semibold">+{quiz.xp_reward} XP</span>
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-6 h-6 text-purple-400 group-hover:translate-x-2 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }
};

export default CourseDetailPage;