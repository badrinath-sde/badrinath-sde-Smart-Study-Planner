import { useState, useEffect } from 'react';
import { getTasks, getSchedules } from '../api/axios';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

const CalendarPage = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [taskRes, schedRes] = await Promise.all([getTasks({}), getSchedules()]);
      setTasks(taskRes.data);
      setSchedules(schedRes.data);
    } catch {} finally { setLoading(false); }
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const getDateStr = (day) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const getEventsForDay = (day) => {
    if (!day) return { dayTasks: [], daySchedules: [] };
    const dateStr = getDateStr(day);
    const dayTasks = tasks.filter(t => t.dueDate && t.dueDate.substring(0, 10) === dateStr);
    const daySchedules = schedules.filter(s => s.date && s.date.substring(0, 10) === dateStr);
    return { dayTasks, daySchedules };
  };

  const isOverdue = (task) => {
    return task.status !== 'completed' && new Date(task.dueDate) < today;
  };

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToday = () => setCurrentDate(new Date());

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Calendar</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">View your schedule and deadlines</p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{monthName}</h2>
          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
              <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
            <button onClick={goToday} className="px-3 py-1.5 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-gray-600 dark:text-gray-400">
              Today
            </button>
            <button onClick={nextMonth} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
              <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
          </div>
        </div>

        {/* Days of week header */}
        <div className="grid grid-cols-7 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
            <div key={d} className="py-3 text-center text-sm font-semibold text-sidebar dark:text-primary-400 bg-sidebar/5 dark:bg-primary-900/10 first:rounded-l-lg last:rounded-r-lg">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 border-t border-l border-gray-200 dark:border-gray-700">
          {days.map((day, i) => {
            const { dayTasks, daySchedules } = getEventsForDay(day);
            const dateStr = day ? getDateStr(day) : '';
            const isToday = dateStr === todayStr;
            const hasOverdue = dayTasks.some(isOverdue);

            return (
              <div key={i} className={`min-h-[100px] p-2 border-b border-r border-gray-200 dark:border-gray-700 ${
                isToday ? 'bg-primary-50/50 dark:bg-primary-900/10' : ''
              } ${!day ? 'bg-gray-50/50 dark:bg-gray-800/50' : ''}`}>
                {day && (
                  <>
                    <span className={`text-sm font-medium ${
                      isToday ? 'w-7 h-7 bg-primary-600 text-white rounded-full flex items-center justify-center' :
                      hasOverdue ? 'text-red-600' : 'text-gray-700 dark:text-gray-300'
                    }`}>
                      {day}
                    </span>
                    <div className="mt-1 space-y-1">
                      {dayTasks.slice(0, 2).map(t => (
                        <div key={t._id}
                          className="text-xs px-1.5 py-0.5 rounded truncate"
                          style={{ backgroundColor: t.subject.color + '20', color: t.subject.color }}>
                          {t.title}
                        </div>
                      ))}
                      {daySchedules.slice(0, 2).map(s => (
                        <div key={s._id}
                          className="text-xs px-1.5 py-0.5 rounded truncate bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400">
                          📚 {s.topic}
                        </div>
                      ))}
                      {(dayTasks.length + daySchedules.length) > 2 && (
                        <p className="text-xs text-gray-400">+{dayTasks.length + daySchedules.length - 2} more</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CalendarPage;
