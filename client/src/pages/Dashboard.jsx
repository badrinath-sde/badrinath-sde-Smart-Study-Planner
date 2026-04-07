import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getStats } from '../api/axios';
import { BookOpen, CheckCircle2, Clock, Timer, AlertTriangle, Plus, Loader2, LampDesk, CheckSquare, Brain } from 'lucide-react';


const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data } = await getStats();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    );
  }

  const statCards = [
    { label: 'Total Tasks', value: stats?.totalTasks || 0, icon: BookOpen, color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400', iconBg: 'bg-blue-500' },
    { label: 'Completed', value: stats?.completedTasks || 0, icon: CheckCircle2, color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400', iconBg: 'bg-green-500' },
    { label: 'In Progress', value: stats?.inProgressTasks || 0, icon: Clock, color: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400', iconBg: 'bg-orange-500' },
    { label: 'Hours Studied', value: `${stats?.hoursStudied || 0}/${stats?.totalScheduledHours || 0}`, icon: Timer, color: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400', iconBg: 'bg-emerald-500' },
  ];



  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">Track your study progress and manage tasks</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/tasks')}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-100 dark:shadow-none font-medium text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
          <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center text-blue-600 mb-4">
            <CheckSquare className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Tasks</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{stats?.totalTasks || 0}</p>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center text-emerald-600 mb-4">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Completed</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{stats?.completedTasks || 0}</p>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
          <div className="w-12 h-12 bg-amber-50 dark:bg-amber-900/20 rounded-xl flex items-center justify-center text-amber-600 mb-4">
            <Clock className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">In Progress</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{stats?.inProgressTasks || 0}</p>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
          <div className="w-12 h-12 bg-teal-50 dark:bg-teal-900/20 rounded-xl flex items-center justify-center text-teal-600 mb-4">
            <Brain className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Hours Studied</p>
          <div className="flex items-baseline gap-1 mt-1">
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats?.hoursStudied || 0}</p>
            <p className="text-lg font-semibold text-gray-400">/24h</p>
          </div>
        </div>
      </div>

      {/* Study Guide */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          💡 Study Guide — What to Focus On
        </h2>

        {stats?.overdueTasks?.length > 0 && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 mb-4">
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-semibold">
              <AlertTriangle className="w-5 h-5" />
              {stats.overdueTasks.length} overdue task{stats.overdueTasks.length > 1 ? 's' : ''}!
            </div>
            <p className="text-red-600/80 dark:text-red-400/80 text-sm mt-1">
              {stats.overdueTasks.map(t => t.subject.name).join(', ')}
            </p>
          </div>
        )}

        <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">Recommended study order:</p>
        
        {stats?.overdueTasks?.length > 0 ? (
          <div className="space-y-3">
            {stats.overdueTasks.map((task, i) => (
              <div key={task._id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-lg flex items-center justify-center text-sm font-bold">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{task.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: task.subject.color + '20', color: task.subject.color }}>
                        {task.subject.name}
                      </span>
                      <span className="text-xs text-red-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Overdue
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleUpdateTask(task._id, 'completed')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium transition-colors"
                >
                  Done
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-400 dark:text-gray-500 text-sm">No overdue tasks. Great job! 🎉</p>
        )}
      </div>



      {/* Recent Activity */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Recent Activity</h2>
        {stats?.recentTasks?.length > 0 ? (
          <div className="space-y-3">
            {stats.recentTasks.map(task => (
              <div key={task._id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{task.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {task.subject.name} • {new Date(task.updatedAt).toLocaleDateString()}
                  </p>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  task.status === 'completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                  task.status === 'in-progress' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                  'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                }`}>
                  {task.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-400 text-sm text-center py-4">No recent activity</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
