import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import Sidebar from '../components/Sidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Lock, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

const CoursesPage = ({ user, onLogout }) => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      const response = await axios.get(`${API}/courses`);
      // Sort courses alphabetically
      const sortedCourses = response.data.sort((a, b) => a.name.localeCompare(b.name));
      setCourses(sortedCourses);
    } catch (error) {
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const handleCourseClick = (course) => {
    if (course.is_active) {
      navigate(`/course/${course.id}`);
    } else {
      toast.info('This course is coming soon!');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex">
      <Sidebar user={user} onLogout={onLogout} activePage="courses" />

      <div className="flex-1 p-8 overflow-y-auto">
        {/* Header */}
        <div className="mb-8 animate-fade-in" data-testid="courses-header">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
              LearnQuest
            </h1>
          </div>
          <p className="text-lg text-blue-200">Choose your learning path and master technical skills</p>
        </div>

        {/* Courses Grid */}
        {loading ? (
          <div className="text-white text-center py-20">Loading courses...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {courses.map((course, index) => (
              <Card
                key={course.id}
                data-testid={`course-card-${course.name.toLowerCase()}`}
                onClick={() => handleCourseClick(course)}
                className={`bg-slate-900/50 backdrop-blur-xl border-slate-700 hover:border-blue-500 cursor-pointer group animate-fade-in ${
                  !course.is_active ? 'opacity-60' : ''
                }`}
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-purple-600/20 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                      {course.is_active ? (
                        <BookOpen className="w-6 h-6 text-blue-400" />
                      ) : (
                        <Lock className="w-6 h-6 text-slate-500" />
                      )}
                    </div>
                    {course.is_active && (
                      <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                        Active
                      </Badge>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
                      {course.name}
                    </h3>
                    <p className="text-sm text-slate-400">{course.description}</p>
                  </div>

                  {course.is_active && (
                    <div className="flex items-center justify-between pt-4 border-t border-slate-700">
                      <span className="text-xs text-slate-500">{course.total_modules} modules</span>
                      <span className="text-xs text-purple-400 font-semibold">+{course.xp_reward} XP</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CoursesPage;