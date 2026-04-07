import { useState, useEffect } from 'react';
import { getSchedules, createSchedule, updateSchedule, deleteSchedule, getSubjects } from '../api/axios';
import { Plus, Trash2, CalendarDays, Clock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const Schedule = () => {
  const [schedules, setSchedules] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ subject: '', topic: '', date: '', hours: 1 });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [schedRes, subRes] = await Promise.all([getSchedules(), getSubjects()]);
      setSchedules(schedRes.data);
      setSubjects(subRes.data);
    } catch { toast.error('Failed to fetch data'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject) return toast.error('Please select a subject');
    try {
      const subject = JSON.parse(form.subject);
      await createSchedule({ subject, topic: form.topic, date: form.date, hours: form.hours });
      toast.success('Schedule added!');
      setForm({ subject: '', topic: '', date: '', hours: 1 });
      fetchData();
    } catch { toast.error('Failed to add schedule'); }
  };

  const handleComplete = async (id) => {
    try {
      await updateSchedule(id, { status: 'completed' });
      toast.success('Marked as completed!');
      fetchData();
    } catch { toast.error('Failed to update'); }
  };

  const handleDelete = async (id) => {
    try {
      await deleteSchedule(id);
      toast.success('Schedule deleted');
      fetchData();
    } catch { toast.error('Failed to delete'); }
  };

  const today = new Date().toISOString().split('T')[0];
  const todaySchedules = schedules.filter(s => new Date(s.date).toISOString().split('T')[0] === today);
  const otherSchedules = schedules.filter(s => new Date(s.date).toISOString().split('T')[0] !== today);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Study Schedule</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Plan what topics to study and when</p>
      </div>

      {/* Add Schedule Form */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
          📅 Add Study Schedule
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Plan what topics you'll study and when</p>

        {subjects.length === 0 ? (
          <p className="text-amber-600 dark:text-amber-400 text-sm bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
            ⚠️ Please add subjects in Settings first before creating schedules.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[140px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject</label>
              <select value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} required
                className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm">
                <option value="">Select subject</option>
                {subjects.map(s => <option key={s._id} value={JSON.stringify({ name: s.name, color: s.color })}>{s.name}</option>)}
              </select>
            </div>
            <div className="flex-1 min-w-[140px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Topic</label>
              <input type="text" value={form.topic} onChange={e => setForm({...form, topic: e.target.value})} required placeholder="e.g. Chapter 3 - Arrays"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm" />
            </div>
            <div className="w-[140px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
              <input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} required
                className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm" />
            </div>
            <div className="w-[80px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Hours</label>
              <input type="number" min="1" max="24" value={form.hours} onChange={e => setForm({...form, hours: Number(e.target.value)})}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm" />
            </div>
            <button type="submit" className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" /> Add
            </button>
          </form>
        )}
      </div>

      {/* Today's Schedule */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          📋 Today's Schedule
        </h2>
        {todaySchedules.length > 0 ? (
          <div className="space-y-3">
            {todaySchedules.map(s => (
              <ScheduleItem key={s._id} schedule={s} onComplete={handleComplete} onDelete={handleDelete} />
            ))}
          </div>
        ) : (
          <p className="text-gray-400 text-sm text-center py-4">No schedule for today</p>
        )}
      </div>

      {/* All Other Schedules */}
      {otherSchedules.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">All Schedules</h2>
          <div className="space-y-3">
            {otherSchedules.map(s => (
              <ScheduleItem key={s._id} schedule={s} onComplete={handleComplete} onDelete={handleDelete} />
            ))}
          </div>
        </div>
      )}

      {schedules.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-400 text-lg">No schedules yet</p>
          <p className="text-gray-400 text-sm mt-1">Add subjects first, then create your study schedule</p>
        </div>
      )}
    </div>
  );
};

const ScheduleItem = ({ schedule: s, onComplete, onDelete }) => (
  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl hover:shadow-sm transition-shadow">
    <div className="flex items-center gap-3">
      <input
        type="checkbox"
        checked={s.status === 'completed'}
        onChange={() => s.status !== 'completed' && onComplete(s._id)}
        className="w-5 h-5 rounded-full border-2 border-gray-300 dark:border-gray-500 cursor-pointer accent-blue-600"
      />
      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.subject.color }} />
      <div>
        <p className={`font-medium ${s.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-900 dark:text-white'}`}>
          {s.topic}
        </p>
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          <span style={{ color: s.subject.color }}>{s.subject.name}</span>
          <span>•</span>
          <span>{s.hours}h</span>
          <span>•</span>
          <span>{new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>
    </div>
    <div className="flex items-center gap-2">
      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
        s.status === 'completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
      }`}>
        {s.status === 'completed' ? 'Completed' : 'Pending'}
      </span>
      <button onClick={() => onDelete(s._id)} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-red-400 hover:text-red-600 transition-colors">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  </div>
);

export default Schedule;
