import { useState, useEffect } from 'react';
import { getTasks, createTask, updateTask, deleteTask, getSubjects } from '../api/axios';
import { Plus, Trash2, Calendar, Clock, Loader2, Filter, X, Play, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterSubject, setFilterSubject] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm] = useState({
    title: '', description: '', subject: null, priority: 'Medium', dueDate: '', estimatedHours: 1
  });

  useEffect(() => {
    fetchData();
  }, [filterSubject, filterPriority, filterStatus]);

  const fetchData = async () => {
    try {
      const [tasksRes, subjectsRes] = await Promise.all([
        getTasks({ subject: filterSubject, priority: filterPriority, status: filterStatus }),
        getSubjects()
      ]);
      setTasks(tasksRes.data);
      setSubjects(subjectsRes.data);
    } catch (err) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject) return toast.error('Please select a subject');
    try {
      await createTask(form);
      toast.success('Task created!');
      setShowForm(false);
      setForm({ title: '', description: '', subject: null, priority: 'Medium', dueDate: '', estimatedHours: 1 });
      fetchData();
    } catch (err) {
      toast.error('Failed to create task');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const progress = status === 'completed' ? 100 : status === 'in-progress' ? 50 : 0;
      await updateTask(id, { status, progress });
      toast.success(`Task ${status === 'completed' ? 'completed' : 'started'}!`);
      fetchData();
    } catch (err) {
      toast.error('Failed to update task');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteTask(id);
      toast.success('Task deleted');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete task');
    }
  };

  const priorityColor = (p) => {
    if (p === 'High') return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    if (p === 'Medium') return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
    return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
  };

  const statusColor = (s) => {
    if (s === 'completed') return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
    if (s === 'in-progress') return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
    return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400';
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Tasks</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Create and manage your study tasks</p>
        </div>
        <button
          onClick={() => {
            if (subjects.length === 0) return toast.error('Please add subjects first in Settings');
            setShowForm(true);
          }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-100 dark:shadow-none font-medium text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)}
          className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">All Subjects</option>
          {subjects.map(s => <option key={s._id} value={s.name}>{s.name}</option>)}
        </select>
        <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
          className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">All Priorities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Add Task Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl animate-fadeIn" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add New Task</h2>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" placeholder="Task title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required
                className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
              <textarea placeholder="Description (optional)" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
              <div className="grid grid-cols-2 gap-3">
                <select value={form.subject ? JSON.stringify(form.subject) : ''} onChange={e => setForm({ ...form, subject: JSON.parse(e.target.value) })} required
                  className="px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Select subject</option>
                  {subjects.map(s => <option key={s._id} value={JSON.stringify({ name: s.name, color: s.color })}>{s.name}</option>)}
                </select>
                <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}
                  className="px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500">
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} required
                  className="px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                <input type="number" min="1" max="100" placeholder="Hours" value={form.estimatedHours} onChange={e => setForm({ ...form, estimatedHours: Number(e.target.value) })}
                  className="px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <button type="submit" className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-blue-100 dark:shadow-none">
                Create Task
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Task Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {tasks.map(task => (
          <div key={task._id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
            <h3 className="font-semibold text-gray-900 dark:text-white">{task.title}</h3>
            {task.description && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{task.description}</p>}

            <div className="flex flex-wrap gap-2 mt-3">
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${priorityColor(task.priority)}`}>
                {task.priority.toLowerCase()}
              </span>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor(task.status)}`}>
                {task.status}
              </span>
              <span className="text-xs px-2 py-1 rounded-full font-medium" style={{ backgroundColor: task.subject.color + '20', color: task.subject.color }}>
                {task.subject.name}
              </span>
            </div>

            {/* Progress */}
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                <span>Progress</span>
                <span>{task.progress || 0}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all duration-300"
                  style={{ width: `${task.progress || 0}%`, backgroundColor: task.subject.color }}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 mt-3 text-xs text-gray-500 dark:text-gray-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(task.dueDate).toLocaleDateString()}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {task.completedHours || 0}/{task.estimatedHours}h
              </span>
            </div>

            {/* Actions */}
            {task.status !== 'completed' && (
              <button
                onClick={() => handleStatusChange(task._id, task.status === 'pending' ? 'in-progress' : 'completed')}
                className="w-full mt-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm"
              >
                {task.status === 'pending' ? (
                  <><Play className="w-4 h-4" /> Start Task</>
                ) : (
                  <><CheckCircle className="w-4 h-4" /> Complete</>
                )}
              </button>
            )}
            {task.status === 'completed' && (
              <div className="w-full mt-4 py-2.5 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-xl font-medium text-center text-sm flex items-center justify-center gap-2">
                <CheckCircle className="w-4 h-4" /> Completed
              </div>
            )}
            <button
              onClick={() => handleDelete(task._id)}
              className="w-full mt-2 py-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-1"
            >
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          </div>
        ))}
      </div>

      {tasks.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-400 dark:text-gray-500 text-lg">No tasks yet</p>
          <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">
            {subjects.length === 0 ? 'Add subjects in Settings first, then create tasks' : 'Click "Add Task" to create your first task'}
          </p>
        </div>
      )}
    </div>
  );
};

export default Tasks;
