import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Clock, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import Editor from '@monaco-editor/react';

const QuizPage = ({ user }) => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    fetchQuiz();
  }, [quizId]);

  useEffect(() => {
    if (timeLeft > 0 && !result) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && quiz && !result) {
      handleSubmit();
    }
  }, [timeLeft, result]);

  const fetchQuiz = async () => {
    try {
      const response = await axios.get(`${API}/quizzes/${quizId}`);
      setQuiz(response.data);
      setTimeLeft(response.data.time_limit * 60);
    } catch (error) {
      toast.error('Failed to load quiz');
    } finally {
      setLoading(false);
    }
  };

  const enterFullscreen = () => {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen();
    }
    setFullscreen(true);
  };

  const handleAnswer = (questionId, answer) => {
    setAnswers({ ...answers, [questionId]: answer });
  };

  const handleNext = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const timeTaken = Math.floor((Date.now() - startTime) / 1000);

    try {
      const response = await axios.post(
        `${API}/quizzes/${quizId}/submit`,
        { quiz_id: quizId, answers, time_taken: timeTaken },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setResult(response.data);
      toast.success(`Quiz completed! You scored ${response.data.score}/${response.data.total_questions}`);
    } catch (error) {
      toast.error('Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading quiz...</div>
      </div>
    );
  }

  if (!fullscreen && !result) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex items-center justify-center p-4">
        <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700 max-w-md w-full" data-testid="fullscreen-prompt">
          <CardContent className="p-8 text-center space-y-6">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-500/20 to-pink-600/20 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-10 h-10 text-purple-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
                Enable Fullscreen Mode
              </h2>
              <p className="text-slate-400">
                This quiz requires fullscreen mode for better focus and experience.
              </p>
            </div>
            <div className="space-y-3">
              <Button
                data-testid="enable-fullscreen-button"
                onClick={enterFullscreen}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold py-6"
              >
                Start Quiz in Fullscreen
              </Button>
              <Button
                data-testid="cancel-quiz-button"
                onClick={() => navigate(-1)}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (result) {
    const percentage = (result.score / result.total_questions) * 100;
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex items-center justify-center p-4">
        <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-700 max-w-2xl w-full" data-testid="quiz-result">
          <CardContent className="p-8 space-y-6">
            <div className="text-center space-y-4">
              <div className="w-24 h-24 bg-gradient-to-br from-purple-500/20 to-pink-600/20 rounded-full flex items-center justify-center mx-auto">
                {percentage >= 70 ? (
                  <CheckCircle className="w-12 h-12 text-green-400" />
                ) : (
                  <XCircle className="w-12 h-12 text-red-400" />
                )}
              </div>
              <h2 className="text-3xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                Quiz Completed!
              </h2>
              <div className="flex items-center justify-center gap-8 text-center">
                <div>
                  <div className="text-4xl font-bold text-purple-400">{result.score}</div>
                  <div className="text-sm text-slate-400">Correct Answers</div>
                </div>
                <div className="w-px h-16 bg-slate-700"></div>
                <div>
                  <div className="text-4xl font-bold text-blue-400">{percentage.toFixed(0)}%</div>
                  <div className="text-sm text-slate-400">Score</div>
                </div>
                <div className="w-px h-16 bg-slate-700"></div>
                <div>
                  <div className="text-4xl font-bold text-cyan-400">+{result.xp_earned}</div>
                  <div className="text-sm text-slate-400">XP Earned</div>
                </div>
              </div>
            </div>

            {result.wrong_questions && result.wrong_questions.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>
                  Review Wrong Answers
                </h3>
                <div className="space-y-3">
                  {result.wrong_questions.map((wq, index) => (
                    <div key={index} className="p-4 bg-slate-800/50 rounded-lg border border-red-500/30">
                      <p className="text-white font-semibold mb-2">{wq.question}</p>
                      <div className="space-y-1 text-sm">
                        <p className="text-red-400">Your answer: {wq.user_answer || 'Not answered'}</p>
                        <p className="text-green-400">Correct answer: {wq.correct_answer}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-4">
              <Button
                data-testid="view-dashboard-button"
                onClick={() => navigate('/dashboard')}
                className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold py-6"
              >
                View Dashboard
              </Button>
              <Button
                data-testid="back-to-course-button"
                onClick={() => navigate(-1)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-6"
              >
                Back to Course
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const question = quiz.questions[currentQuestion];
  const isLastQuestion = currentQuestion === quiz.questions.length - 1;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-8" data-testid="quiz-question-page">
      {/* Timer Header */}
      <div className="max-w-4xl mx-auto mb-6 flex items-center justify-between">
        <div className="text-white">
          <span className="text-sm text-slate-400">Question {currentQuestion + 1} of {quiz.questions.length}</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-slate-900/50 backdrop-blur-xl border border-slate-700 rounded-lg" data-testid="quiz-timer">
          <Clock className="w-5 h-5 text-blue-400" />
          <span className={`text-lg font-semibold ${timeLeft < 60 ? 'text-red-400' : 'text-white'}`}>
            {formatTime(timeLeft)}
          </span>
        </div>
      </div>

      {/* Question Card */}
      <Card className="max-w-4xl mx-auto bg-slate-900/50 backdrop-blur-xl border-slate-700">
        <CardContent className="p-8 space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-white mb-4" style={{ fontFamily: 'Space Grotesk' }} data-testid="question-text">
              {question.question_text}
            </h2>
            {question.type === 'mcq' && (
              <div className="space-y-3" data-testid="mcq-options">
                {question.options?.map((option, index) => (
                  <button
                    key={index}
                    data-testid={`option-${index}`}
                    onClick={() => handleAnswer(question.id, option)}
                    className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                      answers[question.id] === option
                        ? 'bg-purple-500/20 border-purple-500 text-white'
                        : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                        answers[question.id] === option ? 'border-purple-500 bg-purple-500' : 'border-slate-600'
                      }`}>
                        {answers[question.id] === option && (
                          <div className="w-3 h-3 rounded-full bg-white"></div>
                        )}
                      </div>
                      <span>{option}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {question.type === 'coding' && (
              <div className="space-y-3" data-testid="coding-editor">
                <p className="text-sm text-slate-400">Write your code below:</p>
                <Editor
                  height="300px"
                  defaultLanguage="python"
                  theme="vs-dark"
                  value={answers[question.id] || ''}
                  onChange={(value) => handleAnswer(question.id, value)}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbers: 'on',
                    roundedSelection: true,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                  }}
                />
              </div>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex gap-4 pt-4 border-t border-slate-700">
            <Button
              data-testid="previous-button"
              onClick={handlePrevious}
              disabled={currentQuestion === 0}
              className="bg-slate-800 hover:bg-slate-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ← Previous
            </Button>
            <div className="flex-1"></div>
            {!isLastQuestion ? (
              <Button
                data-testid="next-button"
                onClick={handleNext}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Next →
              </Button>
            ) : (
              <Button
                data-testid="submit-quiz-button"
                onClick={handleSubmit}
                disabled={submitting}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold"
              >
                {submitting ? 'Submitting...' : 'Submit Quiz'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QuizPage;