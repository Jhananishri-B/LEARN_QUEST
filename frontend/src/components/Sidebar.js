import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { BookOpen, BarChart3, MessageSquare, LogOut, Sparkles } from 'lucide-react';

const Sidebar = ({ user, onLogout, activePage }) => {
  const navigate = useNavigate();

  const menuItems = [
    { id: 'courses', label: 'Courses', icon: BookOpen, path: '/courses' },
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3, path: '/dashboard' },
  ];

  return (
    <div className="w-64 bg-slate-900/50 backdrop-blur-xl border-r border-slate-700 p-6 space-y-6 flex flex-col" data-testid="sidebar">
      {/* User Profile */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-700">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-white" style={{ fontFamily: 'Space Grotesk' }}>LearnQuest</span>
        </div>

        <div className="flex items-center gap-3" data-testid="user-profile">
          <Avatar>
            <AvatarImage src={user?.profile_pic} />
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
              {user?.username?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold truncate">{user?.username}</p>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-yellow-400">Lv {user?.level}</span>
              <span className="text-slate-500">•</span>
              <span className="text-purple-400">{user?.xp} XP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Items */}
      <div className="flex-1 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              data-testid={`sidebar-${item.id}`}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Feedback (Placeholder) */}
      <div className="space-y-2 pt-4 border-t border-slate-700">
        <button
          data-testid="sidebar-feedback"
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-all"
          onClick={() => alert('Feedback feature coming soon!')}
        >
          <MessageSquare className="w-5 h-5" />
          <span className="font-medium">Feedback</span>
        </button>
        
        <Button
          data-testid="sidebar-logout"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border-none"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Logout</span>
        </Button>
      </div>
    </div>
  );
};

export default Sidebar;