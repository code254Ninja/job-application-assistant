import { useQuery } from '@tanstack/react-query';
import { 
  Target, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  XCircle,
  Briefcase,
  Calendar
} from 'lucide-react';
import { applicationsApi } from '../api';

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: () => applicationsApi.getStats().then(res => res.data),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const dailyProgress = stats?.dailyGoal ? (stats.dailyGoal.completed / stats.dailyGoal.target) * 100 : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Track your job application progress</p>
      </div>

      {/* Daily Goal Progress */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-5 h-5" />
              <span className="text-blue-100 font-medium">Today's Goal</span>
            </div>
            <div className="text-5xl font-bold">
              {stats?.dailyGoal?.completed || 0}
              <span className="text-2xl text-blue-200">/{stats?.dailyGoal?.target || 20}</span>
            </div>
            <p className="text-blue-100 mt-2">applications submitted</p>
          </div>
          <div className="w-32 h-32 relative">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="64"
                cy="64"
                r="56"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="12"
                fill="none"
              />
              <circle
                cx="64"
                cy="64"
                r="56"
                stroke="white"
                strokeWidth="12"
                fill="none"
                strokeDasharray={`${dailyProgress * 3.52} 352`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold">{Math.round(dailyProgress)}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={Briefcase}
          label="Total Applications"
          value={stats?.total || 0}
          color="blue"
        />
        <StatCard
          icon={Calendar}
          label="This Week"
          value={stats?.thisWeek || 0}
          color="indigo"
        />
        <StatCard
          icon={CheckCircle2}
          label="Applied"
          value={stats?.byStatus?.applied || 0}
          color="green"
        />
        <StatCard
          icon={Clock}
          label="Pending"
          value={stats?.byStatus?.pending || 0}
          color="yellow"
        />
      </div>

      {/* Application Status Breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Application Status</h2>
        <div className="space-y-4">
          <StatusBar label="Applied" count={stats?.byStatus?.applied || 0} total={stats?.total || 1} color="bg-green-500" />
          <StatusBar label="Pending" count={stats?.byStatus?.pending || 0} total={stats?.total || 1} color="bg-yellow-500" />
          <StatusBar label="Interview" count={stats?.byStatus?.interview || 0} total={stats?.total || 1} color="bg-blue-500" />
          <StatusBar label="Rejected" count={stats?.byStatus?.rejected || 0} total={stats?.total || 1} color="bg-red-500" />
          <StatusBar label="Offer" count={stats?.byStatus?.offer || 0} total={stats?.total || 1} color="bg-purple-500" />
        </div>
      </div>

      {/* Quick Tips */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200 p-6">
        <h2 className="text-lg font-semibold text-amber-900 mb-3">💡 Tips for Success</h2>
        <ul className="space-y-2 text-amber-800">
          <li>• Tailor your resume for each application using our AI feature</li>
          <li>• Apply to jobs posted within the last 7 days for best response rates</li>
          <li>• Focus on Senior Software Engineering and Data Engineering roles</li>
          <li>• Track all applications to follow up effectively</li>
        </ul>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className={`w-12 h-12 rounded-lg ${colors[color]} flex items-center justify-center mb-4`}>
        <Icon className="w-6 h-6" />
      </div>
      <p className="text-gray-500 text-sm">{label}</p>
      <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}

function StatusBar({ label, count, total, color }) {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="font-medium text-gray-900">{count}</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div 
          className={`h-full ${color} rounded-full transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
