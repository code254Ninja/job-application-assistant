import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  CheckCircle2, 
  Clock, 
  XCircle, 
  MessageSquare,
  Calendar,
  Building2,
  MapPin,
  DollarSign,
  FileText,
  Trash2,
  ExternalLink,
  Filter,
  Copy,
  Rocket
} from 'lucide-react';
import toast from 'react-hot-toast';
import { applicationsApi } from '../api';
import { format } from 'date-fns';

const statusConfig = {
  pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  applied: { label: 'Applied', color: 'bg-green-100 text-green-800', icon: CheckCircle2 },
  interview: { label: 'Interview', color: 'bg-blue-100 text-blue-800', icon: MessageSquare },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800', icon: XCircle },
  offer: { label: 'Offer', color: 'bg-purple-100 text-purple-800', icon: CheckCircle2 },
};

export default function Applications() {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);

  const { data: applications, isLoading } = useQuery({
    queryKey: ['applications', filterStatus],
    queryFn: () => applicationsApi.getAll(filterStatus || undefined).then(res => res.data),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => applicationsApi.update(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries(['applications']);
      queryClient.invalidateQueries(['stats']);
      toast.success('Status updated!');
    },
    onError: (err) => toast.error(err.message),
  });

  const markAppliedMutation = useMutation({
    mutationFn: (id) => applicationsApi.markApplied(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['applications']);
      queryClient.invalidateQueries(['stats']);
      toast.success('Marked as applied!');
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => applicationsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['applications']);
      queryClient.invalidateQueries(['stats']);
      toast.success('Application deleted');
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Applications</h1>
          <p className="text-gray-500 mt-1">Track and manage your job applications</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-gray-400" />
          <span className="text-sm font-medium text-gray-700">Filter by status:</span>
          <div className="flex gap-2">
            <button
              onClick={() => setFilterStatus('')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filterStatus === '' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            {Object.entries(statusConfig).map(([key, config]) => (
              <button
                key={key}
                onClick={() => setFilterStatus(key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filterStatus === key ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {config.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Applications List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : applications?.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">No applications yet</h3>
          <p className="text-gray-500 mt-1">Start by searching for jobs and creating applications</p>
        </div>
      ) : (
        <div className="space-y-4">
          {applications?.map((app) => (
            <ApplicationCard
              key={app.id}
              application={app}
              onStatusChange={(status) => updateStatusMutation.mutate({ id: app.id, status })}
              onMarkApplied={() => markAppliedMutation.mutate(app.id)}
              onDelete={() => deleteMutation.mutate(app.id)}
              onViewDetails={() => setSelectedApp(app)}
            />
          ))}
        </div>
      )}

      {/* Details Modal */}
      {selectedApp && (
        <ApplicationDetailsModal
          application={selectedApp}
          onClose={() => setSelectedApp(null)}
        />
      )}
    </div>
  );
}

function ApplicationCard({ application, onStatusChange, onMarkApplied, onDelete, onViewDetails }) {
  const status = statusConfig[application.status] || statusConfig.pending;
  const StatusIcon = status.icon;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-gray-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 text-lg">{application.title}</h3>
              <p className="text-gray-600">{application.company}</p>
            </div>
            <span className={`ml-auto px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 ${status.color}`}>
              <StatusIcon className="w-4 h-4" />
              {status.label}
            </span>
          </div>

          <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-500">
            {application.location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {application.location}
              </span>
            )}
            {application.salary_range && (
              <span className="flex items-center gap-1">
                <DollarSign className="w-4 h-4" />
                {application.salary_range}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              Created {format(new Date(application.created_at), 'MMM d, yyyy')}
            </span>
            {application.applied_at && (
              <span className="flex items-center gap-1 text-green-600">
                <CheckCircle2 className="w-4 h-4" />
                Applied {format(new Date(application.applied_at), 'MMM d, yyyy')}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
        <div className="flex gap-2">
          <select
            value={application.status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {Object.entries(statusConfig).map(([key, config]) => (
              <option key={key} value={key}>{config.label}</option>
            ))}
          </select>
          
          {application.status === 'pending' && (
            <button
              onClick={onMarkApplied}
              className="px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Mark Applied
            </button>
          )}
        </div>

        <div className="flex gap-2">
          {application.source_url && (
            <a
              href={application.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium rounded-lg hover:from-blue-700 hover:to-indigo-700 flex items-center gap-2"
            >
              <Rocket className="w-4 h-4" />
              Go Apply
            </a>
          )}
          <button
            onClick={onViewDetails}
            className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            View Details
          </button>
          <button
            onClick={onDelete}
            className="px-4 py-2 border border-red-300 text-red-600 font-medium rounded-lg hover:bg-red-50 flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ApplicationDetailsModal({ application, onClose }) {
  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success(`${label} copied to clipboard!`);
    }).catch(() => {
      toast.error('Failed to copy');
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{application.title}</h2>
              <p className="text-gray-600">{application.company} • {application.location}</p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Job Description */}
          {application.description && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Job Description</h3>
              <p className="text-gray-600 whitespace-pre-wrap">{application.description}</p>
            </div>
          )}

          {/* Requirements */}
          {application.requirements && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Requirements</h3>
              <p className="text-gray-600 whitespace-pre-wrap">{application.requirements}</p>
            </div>
          )}

          {/* Tailored Resume */}
          {application.tailored_resume && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-gray-900">Tailored Resume</h3>
                <button
                  onClick={() => copyToClipboard(application.tailored_resume, 'Resume')}
                  className="px-3 py-1 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 flex items-center gap-1 font-medium"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Resume
                </button>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-700 whitespace-pre-wrap max-h-64 overflow-y-auto">
                {application.tailored_resume}
              </div>
            </div>
          )}

          {/* Cover Letter */}
          {application.cover_letter && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-gray-900">Cover Letter</h3>
                <button
                  onClick={() => copyToClipboard(application.cover_letter, 'Cover letter')}
                  className="px-3 py-1 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 flex items-center gap-1 font-medium"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Letter
                </button>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-700 whitespace-pre-wrap max-h-64 overflow-y-auto">
                {application.cover_letter}
              </div>
            </div>
          )}

          {/* Notes */}
          {application.notes && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Notes</h3>
              <p className="text-gray-600 whitespace-pre-wrap">{application.notes}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 bg-gray-50 flex gap-3">
          {application.source_url && (
            <a
              href={application.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium rounded-lg hover:from-blue-700 hover:to-indigo-700 flex items-center justify-center gap-2"
            >
              <Rocket className="w-4 h-4" />
              Go Apply on {application.source || 'Job Page'}
            </a>
          )}
          <button
            onClick={onClose}
            className="flex-1 px-6 py-2 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
