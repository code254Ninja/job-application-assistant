import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Search, 
  MapPin, 
  Building2, 
  DollarSign, 
  Clock, 
  ExternalLink,
  Plus,
  Sparkles,
  Loader2,
  Zap,
  CheckCircle2,
  XCircle,
  SkipForward
} from 'lucide-react';
import toast from 'react-hot-toast';
import { jobsApi, applicationsApi, aiApi, resumeApi } from '../api';

export default function Jobs() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('Senior Software Engineer');
  const [location, setLocation] = useState('Remote');
  const [selectedJob, setSelectedJob] = useState(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showAutoApplyModal, setShowAutoApplyModal] = useState(false);
  const [autoApplyResults, setAutoApplyResults] = useState(null);

  const { data: jobs, isLoading, refetch } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => jobsApi.getAll(50, 0).then(res => res.data),
  });

  const { data: resumes } = useQuery({
    queryKey: ['resumes'],
    queryFn: () => resumeApi.getAll().then(res => res.data),
  });

  const { data: applications } = useQuery({
    queryKey: ['applications'],
    queryFn: () => applicationsApi.getAll().then(res => res.data),
  });

  const appliedJobIds = new Set(applications?.map(a => a.job_id) || []);

  const searchMutation = useMutation({
    mutationFn: () => jobsApi.search(searchQuery, location),
    onSuccess: (res) => {
      queryClient.setQueryData(['jobs'], res.data);
      toast.success(`Found ${res.data.length} jobs!`);
    },
    onError: (err) => toast.error(err.message),
  });

  const autoApplyMutation = useMutation({
    mutationFn: ({ resumeId, jobIds }) => aiApi.autoApply(resumeId, jobIds),
    onSuccess: (res) => {
      setAutoApplyResults(res.data);
      queryClient.invalidateQueries(['applications']);
      queryClient.invalidateQueries(['stats']);
      const { successful, skipped, failed } = res.data.summary;
      toast.success(`Auto-applied to ${successful} jobs! (${skipped} skipped, ${failed} failed)`);
    },
    onError: (err) => {
      toast.error(err.response?.data?.error || err.message);
    },
  });

  const handleSearch = (e) => {
    e.preventDefault();
    searchMutation.mutate();
  };

  const handleApply = (job) => {
    setSelectedJob(job);
    setShowApplyModal(true);
  };

  const handleAutoApply = () => {
    if (!resumes || resumes.length === 0) {
      toast.error('Please upload a resume first on the Resume page');
      return;
    }
    if (!jobs || jobs.length === 0) {
      toast.error('No jobs to apply to. Search for jobs first.');
      return;
    }
    setAutoApplyResults(null);
    setShowAutoApplyModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Find Jobs</h1>
        <p className="text-gray-500 mt-1">Search for Senior Software Engineering and Data Engineering roles</p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">Job Title / Keywords</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g., Senior Data Engineer, Staff Software Engineer"
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="md:w-64">
            <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Remote, San Francisco"
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="md:self-end">
            <button
              type="submit"
              disabled={searchMutation.isPending}
              className="w-full md:w-auto px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {searchMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Search className="w-5 h-5" />
              )}
              Search Jobs
            </button>
          </div>
        </div>
      </form>

      {/* Quick Filters + Auto Apply */}
      <div className="flex flex-wrap items-center gap-2">
        {['Senior Software Engineer', 'Senior Data Engineer', 'Staff Engineer', 'Principal Engineer', 'Data Platform'].map((filter) => (
          <button
            key={filter}
            onClick={() => {
              setSearchQuery(filter);
              searchMutation.mutate();
            }}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-full text-sm hover:bg-gray-200 transition-colors"
          >
            {filter}
          </button>
        ))}
        <div className="ml-auto">
          <button
            onClick={handleAutoApply}
            disabled={!jobs || jobs.length === 0}
            className="px-5 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold rounded-full text-sm hover:from-orange-600 hover:to-red-600 disabled:opacity-50 flex items-center gap-2 shadow-lg hover:shadow-xl transition-all"
          >
            <Zap className="w-4 h-4" />
            Auto Apply All ({jobs?.length || 0})
          </button>
        </div>
      </div>

      {/* Jobs List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : jobs?.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">No jobs found</h3>
          <p className="text-gray-500 mt-1">Try searching for jobs to get started</p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs?.map((job) => (
            <JobCard key={job.id} job={job} applied={appliedJobIds.has(job.id)} onApply={() => handleApply(job)} />
          ))}
        </div>
      )}

      {/* Apply Modal */}
      {showApplyModal && selectedJob && (
        <ApplyModal
          job={selectedJob}
          onClose={() => {
            setShowApplyModal(false);
            setSelectedJob(null);
          }}
        />
      )}

      {/* Auto Apply Modal */}
      {showAutoApplyModal && (
        <AutoApplyModal
          jobs={jobs || []}
          resumes={resumes || []}
          autoApplyMutation={autoApplyMutation}
          autoApplyResults={autoApplyResults}
          onClose={() => {
            setShowAutoApplyModal(false);
            setAutoApplyResults(null);
          }}
        />
      )}
    </div>
  );
}

function JobCard({ job, applied, onApply }) {
  return (
    <div className={`bg-white rounded-xl border p-6 hover:shadow-md transition-shadow ${applied ? 'border-green-300 bg-green-50/30' : 'border-gray-200'}`}>
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-gray-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-gray-900 text-lg">{job.title}</h3>
                {applied && (
                  <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Applied
                  </span>
                )}
              </div>
              <p className="text-gray-600">{job.company}</p>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-500">
            <span className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              {job.location}
            </span>
            {job.salary_range && (
              <span className="flex items-center gap-1">
                <DollarSign className="w-4 h-4" />
                {job.salary_range}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {job.posted_date}
            </span>
          </div>

          <p className="mt-4 text-gray-600 line-clamp-2">{job.description}</p>

          <div className="flex flex-wrap gap-2 mt-4">
            <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
              {job.job_type}
            </span>
            <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
              {job.source}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 ml-4">
          <button
            onClick={onApply}
            disabled={applied}
            className={`px-4 py-2 font-medium rounded-lg flex items-center gap-2 ${applied ? 'bg-green-100 text-green-700 cursor-default' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
          >
            {applied ? (
              <><CheckCircle2 className="w-4 h-4" /> Applied</>
            ) : (
              <><Plus className="w-4 h-4" /> Apply</>
            )}
          </button>
          {job.source_url && (
            <a
              href={job.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              View
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function ApplyModal({ job, onClose }) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [selectedResume, setSelectedResume] = useState(null);
  const [tailoredResume, setTailoredResume] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [matchScore, setMatchScore] = useState(null);

  const { data: resumes } = useQuery({
    queryKey: ['resumes'],
    queryFn: () => resumeApi.getAll().then(res => res.data),
  });

  const tailorMutation = useMutation({
    mutationFn: () => aiApi.tailorResume(selectedResume, job.id),
    onSuccess: (res) => {
      setTailoredResume(res.data.tailored_resume);
      toast.success('Resume tailored successfully!');
    },
    onError: (err) => toast.error(err.message),
  });

  const coverLetterMutation = useMutation({
    mutationFn: () => aiApi.generateCoverLetter(selectedResume, job.id),
    onSuccess: (res) => {
      setCoverLetter(res.data.cover_letter);
      toast.success('Cover letter generated!');
    },
    onError: (err) => toast.error(err.message),
  });

  const matchScoreMutation = useMutation({
    mutationFn: () => aiApi.getMatchScore(selectedResume, job.id),
    onSuccess: (res) => {
      setMatchScore(res.data);
    },
    onError: (err) => toast.error(err.message),
  });

  const createApplicationMutation = useMutation({
    mutationFn: (data) => applicationsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['stats']);
      queryClient.invalidateQueries(['applications']);
      toast.success('Application created! Go to Applications to mark as applied.');
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleGenerateAll = () => {
    if (!selectedResume) {
      toast.error('Please select a resume first');
      return;
    }
    tailorMutation.mutate();
    coverLetterMutation.mutate();
    matchScoreMutation.mutate();
  };

  const handleSaveApplication = () => {
    createApplicationMutation.mutate({
      job_id: job.id,
      resume_id: selectedResume,
      tailored_resume: tailoredResume,
      cover_letter: coverLetter,
      status: 'pending',
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{job.title}</h2>
              <p className="text-gray-600">{job.company} • {job.location}</p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Step 1: Select Resume */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">1. Select Your Resume</h3>
            {resumes?.length === 0 ? (
              <p className="text-gray-500">No resumes uploaded. Go to Resume page to upload one.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {resumes?.map((resume) => (
                  <button
                    key={resume.id}
                    onClick={() => setSelectedResume(resume.id)}
                    className={`p-4 border rounded-lg text-left transition-colors ${
                      selectedResume === resume.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <p className="font-medium text-gray-900">{resume.filename}</p>
                    <p className="text-sm text-gray-500 mt-1">
                      Uploaded {new Date(resume.created_at).toLocaleDateString()}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step 2: AI Generation */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900">2. AI-Powered Customization</h3>
              <button
                onClick={handleGenerateAll}
                disabled={!selectedResume || tailorMutation.isPending}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium rounded-lg hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 flex items-center gap-2"
              >
                {tailorMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                Generate All
              </button>
            </div>

            {/* Match Score */}
            {matchScore && (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-green-800">Match Score</span>
                  <span className="text-2xl font-bold text-green-600">{matchScore.score}%</span>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div>
                    <p className="text-sm font-medium text-green-700 mb-1">Matching Skills</p>
                    <div className="flex flex-wrap gap-1">
                      {matchScore.matchingSkills?.map((skill) => (
                        <span key={skill} className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-red-700 mb-1">Missing Skills</p>
                    <div className="flex flex-wrap gap-1">
                      {matchScore.missingSkills?.map((skill) => (
                        <span key={skill} className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tailored Resume */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Tailored Resume</label>
              <textarea
                value={tailoredResume}
                onChange={(e) => setTailoredResume(e.target.value)}
                placeholder="Click 'Generate All' to create a tailored resume..."
                className="w-full h-48 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>

            {/* Cover Letter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Cover Letter</label>
              <textarea
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Click 'Generate All' to create a cover letter..."
                className="w-full h-48 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveApplication}
            disabled={createApplicationMutation.isPending}
            className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            {createApplicationMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Application
          </button>
        </div>
      </div>
    </div>
  );
}

function AutoApplyModal({ jobs, resumes, autoApplyMutation, autoApplyResults, onClose }) {
  const [selectedResume, setSelectedResume] = useState(null);
  const [selectedJobs, setSelectedJobs] = useState(jobs.map(j => j.id));

  const toggleJob = (jobId) => {
    setSelectedJobs(prev =>
      prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev, jobId]
    );
  };

  const toggleAll = () => {
    if (selectedJobs.length === jobs.length) {
      setSelectedJobs([]);
    } else {
      setSelectedJobs(jobs.map(j => j.id));
    }
  };

  const handleStart = () => {
    if (!selectedResume) {
      toast.error('Please select a resume');
      return;
    }
    if (selectedJobs.length === 0) {
      toast.error('Please select at least one job');
      return;
    }
    autoApplyMutation.mutate({ resumeId: selectedResume, jobIds: selectedJobs });
  };

  const isRunning = autoApplyMutation.isPending;
  const isDone = !!autoApplyResults;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-red-50">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Auto Apply</h2>
                <p className="text-sm text-gray-500">
                  Automatically generate tailored CVs and apply to {selectedJobs.length} jobs
                </p>
              </div>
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
          {/* Step 1: Select Resume */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">1. Select Your Resume</h3>
            {resumes.length === 0 ? (
              <p className="text-red-500 text-sm">No resumes uploaded. Go to Resume page first.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {resumes.map((resume) => (
                  <button
                    key={resume.id}
                    onClick={() => setSelectedResume(resume.id)}
                    disabled={isRunning}
                    className={`p-4 border rounded-lg text-left transition-colors ${
                      selectedResume === resume.id
                        ? 'border-orange-500 bg-orange-50'
                        : 'border-gray-200 hover:border-gray-300'
                    } ${isRunning ? 'opacity-60' : ''}`}
                  >
                    <p className="font-medium text-gray-900">{resume.filename}</p>
                    <p className="text-sm text-gray-500 mt-1">
                      Uploaded {new Date(resume.created_at).toLocaleDateString()}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step 2: Select Jobs */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900">2. Select Jobs to Apply</h3>
              <button
                onClick={toggleAll}
                disabled={isRunning}
                className="text-sm text-orange-600 hover:text-orange-700 font-medium"
              >
                {selectedJobs.length === jobs.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto border border-gray-200 rounded-lg p-2">
              {jobs.map((job) => {
                const result = autoApplyResults?.results?.find(r => r.job_id === job.id);
                return (
                  <label
                    key={job.id}
                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                      result?.status === 'success' ? 'bg-green-50' :
                      result?.status === 'skipped' ? 'bg-yellow-50' :
                      result?.status === 'failed' ? 'bg-red-50' :
                      selectedJobs.includes(job.id) ? 'bg-orange-50' : 'hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedJobs.includes(job.id)}
                      onChange={() => toggleJob(job.id)}
                      disabled={isRunning}
                      className="w-4 h-4 text-orange-500 rounded border-gray-300 focus:ring-orange-500"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm truncate">{job.title}</p>
                      <p className="text-xs text-gray-500">{job.company} • {job.location}</p>
                    </div>
                    {result && (
                      <div className="flex items-center gap-1 shrink-0">
                        {result.status === 'success' && (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                            <span className="text-xs text-green-600 font-medium">Score: {result.match_score}%</span>
                          </>
                        )}
                        {result.status === 'skipped' && (
                          <>
                            <SkipForward className="w-4 h-4 text-yellow-500" />
                            <span className="text-xs text-yellow-600">Skipped</span>
                          </>
                        )}
                        {result.status === 'failed' && (
                          <>
                            <XCircle className="w-4 h-4 text-red-500" />
                            <span className="text-xs text-red-600">Failed</span>
                          </>
                        )}
                      </div>
                    )}
                  </label>
                );
              })}
            </div>
          </div>

          {/* Results Summary */}
          {autoApplyResults && (
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-5 border border-green-200">
              <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                Auto Apply Complete
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">{autoApplyResults.summary.successful}</p>
                  <p className="text-xs text-green-700">Applied</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-yellow-600">{autoApplyResults.summary.skipped}</p>
                  <p className="text-xs text-yellow-700">Skipped</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-red-600">{autoApplyResults.summary.failed}</p>
                  <p className="text-xs text-red-700">Failed</p>
                </div>
              </div>
            </div>
          )}

          {/* Progress indicator */}
          {isRunning && (
            <div className="bg-orange-50 rounded-xl p-5 border border-orange-200">
              <div className="flex items-center gap-3">
                <Loader2 className="w-6 h-6 text-orange-500 animate-spin" />
                <div>
                  <p className="font-semibold text-orange-800">Auto-applying to {selectedJobs.length} jobs...</p>
                  <p className="text-sm text-orange-600">Generating tailored CVs and cover letters for each role</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-between items-center">
          <p className="text-sm text-gray-500">
            {selectedJobs.length} of {jobs.length} jobs selected
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100"
            >
              {isDone ? 'Close' : 'Cancel'}
            </button>
            {!isDone && (
              <button
                onClick={handleStart}
                disabled={isRunning || !selectedResume || selectedJobs.length === 0}
                className="px-6 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold rounded-lg hover:from-orange-600 hover:to-red-600 disabled:opacity-50 flex items-center gap-2"
              >
                {isRunning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Zap className="w-4 h-4" />
                )}
                {isRunning ? 'Applying...' : `Apply to ${selectedJobs.length} Jobs`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
