import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Settings,
  LogOut,
  Home,
  User
} from "lucide-react";
import Switch from '../DarkModeToggle';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [issues, setIssues] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Mock data representing incoming reports
  const mockIssues = [
    {
      _id: "1",
      title: "Pothole on Main Street",
      description: "Large pothole causing traffic issues near downtown area",
      phone: "+91 8264192031",
      email: "reporter1@gmail.com",
      status: "In Progress",
      priority: "High",
      dateReported: "2026-06-28",
      category: "Infrastructure"
    },
    {
      _id: "2",
      title: "Broken Street Light",
      description: "Street light not working on Oak Avenue, creating safety concerns",
      phone: "+91 758393985",
      email: "reporter2@gmail.com",
      status: "Pending",
      priority: "Medium",
      dateReported: "2026-06-29",
      category: "Public Safety"
    },
    {
      _id: "3",
      title: "Park Maintenance Request",
      description: "Playground equipment needs repair at Central Park",
      phone: "+91 8793837454",
      email: "reporter3@gmail.com",
      status: "Resolved",
      priority: "Low",
      dateReported: "2026-06-30",
      category: "Parks & Recreation"
    }
  ];

  const statusConfig = {
    "Pending": { 
      color: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700", 
      icon: Clock,
      dotColor: "bg-amber-400 dark:bg-amber-500"
    },
    "In Progress": { 
      color: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700", 
      icon: RefreshCw,
      dotColor: "bg-blue-400 dark:bg-blue-500"
    },
    "Resolved": { 
      color: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-700", 
      icon: CheckCircle2,
      dotColor: "bg-emerald-400 dark:bg-emerald-500"
    },
    "Rejected": { 
      color: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700", 
      icon: XCircle,
      dotColor: "bg-red-400 dark:bg-red-500"
    }
  };

  const priorityConfig = {
    "High": "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700",
    "Medium": "bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-700",
    "Low": "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700"
  };

  const fetchIssues = React.useCallback(async () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIssues(mockIssues);
      setIsRefreshing(false);
    }, 1000);
  }, []);

  useEffect(() => { 
    fetchIssues(); 
  }, [fetchIssues]);

  const stats = {
    total: issues.length,
    pending: issues.filter(i => i.status === "Pending").length,
    inProgress: issues.filter(i => i.status === "In Progress").length,
    resolved: issues.filter(i => i.status === "Resolved").length
  };

  const handleStatusChange = (issueId, newStatus) => {
    setIssues(prev => 
      prev.map(issue => 
        issue._id === issueId ? { ...issue, status: newStatus } : issue
      )
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900 flex w-full">
      {/* Sidebar (Simplified) */}
      <aside className="w-64 bg-white dark:bg-slate-950 border-r border-gray-200 dark:border-gray-800 flex flex-col justify-between py-6">
        <div>
          <div className="px-6 flex items-center gap-3 mb-8">
            <div className="w-8 h-8 bg-emerald-500 rounded-xl flex items-center justify-center font-bold text-white">CL</div>
            <span className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">CivicLens Admin</span>
          </div>
          <nav className="px-4 space-y-2">
            <Link
              to="/admin/dashboard"
              className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-green-700 dark:text-green-300 bg-green-50 dark:bg-white/10 rounded-xl"
            >
              <Home className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>
          </nav>
        </div>
        <div className="px-6">
          <button
            onClick={() => {
              localStorage.removeItem("token");
              navigate("/login");
            }}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-red-600 hover:text-white hover:bg-red-600 rounded-xl transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="h-16 bg-white dark:bg-slate-950 border-b border-gray-200 dark:border-gray-800 px-8 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">CivicLens Dashboard</h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-green-50 dark:bg-green-950/50">
              <Switch />
            </div>
            <div className="w-10 h-10 bg-slate-100 dark:bg-gray-800 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300">
              <User className="w-5 h-5" />
            </div>
          </div>
        </header>

        {/* Dashboard Panels */}
        <main className="flex-1 p-8 space-y-8">
          {/* Stats Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
              <span className="text-sm text-gray-500 dark:text-gray-400">Total Reports</span>
              <p className="text-3xl font-bold text-gray-800 dark:text-gray-100 mt-2">{stats.total}</p>
            </div>
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
              <span className="text-sm text-gray-500 dark:text-gray-400">Pending</span>
              <p className="text-3xl font-bold text-amber-600 mt-2">{stats.pending}</p>
            </div>
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
              <span className="text-sm text-gray-500 dark:text-gray-400">In Progress</span>
              <p className="text-3xl font-bold text-blue-600 mt-2">{stats.inProgress}</p>
            </div>
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
              <span className="text-sm text-gray-500 dark:text-gray-400">Resolved</span>
              <p className="text-3xl font-bold text-emerald-600 mt-2">{stats.resolved}</p>
            </div>
          </div>

          {/* Reports Grid */}
          <div className="bg-white dark:bg-slate-950 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">Civic Issue Reports</h2>
              <button 
                onClick={fetchIssues}
                disabled={isRefreshing}
                className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400 hover:text-green-700 font-medium"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-sm text-gray-500 dark:text-gray-400">
                    <th className="pb-3 font-semibold">Issue Title</th>
                    <th className="pb-3 font-semibold">Description</th>
                    <th className="pb-3 font-semibold">Priority</th>
                    <th className="pb-3 font-semibold">Status</th>
                    <th className="pb-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm text-gray-700 dark:text-gray-300">
                  {issues.map(issue => {
                    const statusVal = issue.status;
                    const StatusIcon = statusConfig[statusVal]?.icon || Clock;
                    return (
                      <tr key={issue._id}>
                        <td className="py-4 font-medium text-gray-900 dark:text-gray-100">{issue.title}</td>
                        <td className="py-4 text-gray-500 max-w-xs truncate">{issue.description}</td>
                        <td className="py-4">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${priorityConfig[issue.priority]}`}>
                            {issue.priority}
                          </span>
                        </td>
                        <td className="py-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${statusConfig[statusVal]?.color}`}>
                            <StatusIcon className="w-3.5 h-3.5" />
                            {statusVal}
                          </span>
                        </td>
                        <td className="py-4">
                          <select
                            value={issue.status}
                            onChange={(e) => handleStatusChange(issue._id, e.target.value)}
                            className="bg-slate-100 dark:bg-gray-800 border border-gray-250 text-gray-700 dark:text-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-green-500 text-xs font-medium"
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
