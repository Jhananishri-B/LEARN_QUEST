import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import Sidebar from '../components/Sidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';

const LearningPage = ({ user, onLogout }) => {
  const { moduleId } = useParams();
  const navigate = useNavigate();
  const [module, setModule] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchModule();
  }, [moduleId]);

  const fetchModule = async () => {
    try {
      const response = await axios.get(`${API}/modules/${moduleId}`);
      setModule(response.data);
    } catch (error) {
      toast.error('Failed to load module');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    try {
      await axios.post(
        `${API}/progress/update?course_id=${module.course_id}&module_id=${moduleId}`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      toast.success('Progress updated! +10 XP');
      navigate(-1);
    } catch (error) {
      toast.error('Failed to update progress');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex">
        <Sidebar user={user} onLogout={onLogout} activePage="courses" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-white text-xl">Loading module...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex">
      <Sidebar user={user} onLogout={onLogout} activePage="courses" />

      <div className="flex-1 p-8 overflow-y-auto">
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in" data-testid="learning-module">
          <div>
            <Button
              data-testid="back-button"
              onClick={() => navigate(-1)}
              className="mb-4 bg-slate-800 hover:bg-slate-700 text-white"
            >
              ← Back to Modules
            </Button>
          </div>

          <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700">
            <CardContent className="p-8 space-y-6">
              {/* Module Header */}
              <div className="flex items-start gap-4 pb-6 border-b border-slate-700">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500/20 to-cyan-600/20 rounded-xl flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-blue-400" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 bg-blue-500/20 text-blue-400 text-sm rounded-full">Module {module.module_number}</span>
                  </div>
                  <h1 className="text-3xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                    {module.title}
                  </h1>
                </div>
              </div>

              {/* Subtopics */}
              {module.subtopics && module.subtopics.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-white">Topics Covered:</h3>
                  <div className="flex flex-wrap gap-2">
                    {module.subtopics.map((topic, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-slate-800 text-slate-300 text-sm rounded-lg border border-slate-700"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Module Content */}
              <div className="prose prose-invert max-w-none" data-testid="module-content">
                <div className="text-slate-300 leading-relaxed space-y-4">
                  {module.content.split('\n').map((line, index) => {
                    // Handle headers
                    if (line.startsWith('# ')) {
                      return <h1 key={index} className="text-3xl font-bold text-white mt-8 mb-4" style={{ fontFamily: 'Space Grotesk' }}>{line.slice(2)}</h1>;
                    }
                    if (line.startsWith('## ')) {
                      return <h2 key={index} className="text-2xl font-bold text-white mt-6 mb-3" style={{ fontFamily: 'Space Grotesk' }}>{line.slice(3)}</h2>;
                    }
                    if (line.startsWith('### ')) {
                      return <h3 key={index} className="text-xl font-semibold text-blue-300 mt-4 mb-2">{line.slice(4)}</h3>;
                    }
                    // Handle code blocks
                    if (line.startsWith('```')) {
                      return null; // Skip code fence markers
                    }
                    // Handle list items
                    if (line.startsWith('- ')) {
                      return <li key={index} className="ml-4 text-slate-300">{line.slice(2)}</li>;
                    }
                    // Regular paragraphs
                    if (line.trim()) {
                      return <p key={index} className="text-slate-300">{line}</p>;
                    }
                    return <br key={index} />;
                  })}
                </div>
              </div>

              {/* Complete Button */}
              <div className="pt-6 border-t border-slate-700">
                <Button
                  data-testid="complete-module-button"
                  onClick={handleComplete}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-6 rounded-xl flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  Mark as Complete (+10 XP)
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LearningPage;