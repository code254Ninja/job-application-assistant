import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  FileText, 
  Trash2, 
  Edit3, 
  Save,
  X,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { resumeApi, aiApi } from '../api';
import { format } from 'date-fns';

export default function Resume() {
  const queryClient = useQueryClient();
  const [editingResume, setEditingResume] = useState(null);
  const [editedContent, setEditedContent] = useState({});

  const { data: resumes, isLoading } = useQuery({
    queryKey: ['resumes'],
    queryFn: () => resumeApi.getAll().then(res => res.data),
  });

  const { data: aiStatus } = useQuery({
    queryKey: ['aiStatus'],
    queryFn: () => aiApi.getStatus().then(res => res.data),
  });

  const uploadMutation = useMutation({
    mutationFn: (file) => resumeApi.upload(file),
    onSuccess: () => {
      queryClient.invalidateQueries(['resumes']);
      toast.success('Resume uploaded successfully!');
    },
    onError: (err) => toast.error(err.response?.data?.error || err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => resumeApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['resumes']);
      setEditingResume(null);
      toast.success('Resume updated!');
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => resumeApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['resumes']);
      toast.success('Resume deleted');
    },
    onError: (err) => toast.error(err.message),
  });

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      uploadMutation.mutate(acceptedFiles[0]);
    }
  }, [uploadMutation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024,
  });

  const handleEdit = (resume) => {
    setEditingResume(resume.id);
    setEditedContent({
      parsed_content: resume.parsed_content || '',
      skills: resume.skills || '',
      experience: resume.experience || '',
      education: resume.education || '',
    });
  };

  const handleSave = () => {
    updateMutation.mutate({ id: editingResume, data: editedContent });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Resume Management</h1>
        <p className="text-gray-500 mt-1">Upload and manage your resumes for job applications</p>
      </div>

      {/* AI Status Banner */}
      <div className={`rounded-lg p-4 ${aiStatus?.claude_configured ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'}`}>
        <div className="flex items-center gap-3">
          {aiStatus?.claude_configured ? (
            <>
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <span className="text-green-800 font-medium">Claude AI features enabled</span>
            </>
          ) : (
            <>
              <span className="text-amber-800">
                <strong>AI features using fallback mode.</strong> Set <code className="bg-amber-100 px-1 rounded">ANTHROPIC_API_KEY</code> in server/.env for full AI-powered resume tailoring.
              </span>
            </>
          )}
        </div>
      </div>

      {/* Upload Area */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400 bg-white'
        }`}
      >
        <input {...getInputProps()} />
        {uploadMutation.isPending ? (
          <div className="flex flex-col items-center">
            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
            <p className="text-gray-600">Uploading and parsing resume...</p>
          </div>
        ) : (
          <>
            <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-lg font-medium text-gray-700">
              {isDragActive ? 'Drop your resume here' : 'Drag & drop your resume here'}
            </p>
            <p className="text-gray-500 mt-2">or click to browse</p>
            <p className="text-sm text-gray-400 mt-4">Supports PDF, DOCX, and TXT (max 5MB)</p>
          </>
        )}
      </div>

      {/* Resumes List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">Your Resumes</h2>
        
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : resumes?.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No resumes uploaded</h3>
            <p className="text-gray-500 mt-1">Upload your resume to get started</p>
          </div>
        ) : (
          resumes?.map((resume) => (
            <ResumeCard
              key={resume.id}
              resume={resume}
              isEditing={editingResume === resume.id}
              editedContent={editedContent}
              onEdit={() => handleEdit(resume)}
              onSave={handleSave}
              onCancel={() => setEditingResume(null)}
              onDelete={() => deleteMutation.mutate(resume.id)}
              onContentChange={setEditedContent}
              isSaving={updateMutation.isPending}
            />
          ))
        )}
      </div>

      {/* Tips */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-3">📝 Resume Tips for Senior Roles</h3>
        <ul className="space-y-2 text-blue-800">
          <li>• Highlight leadership experience and mentoring</li>
          <li>• Quantify impact with metrics (e.g., "Reduced latency by 40%")</li>
          <li>• Include system design and architecture experience</li>
          <li>• List relevant technologies: Python, Java, Go, Spark, Kafka, AWS, etc.</li>
          <li>• Mention cross-functional collaboration and stakeholder management</li>
        </ul>
      </div>
    </div>
  );
}

function ResumeCard({ 
  resume, 
  isEditing, 
  editedContent, 
  onEdit, 
  onSave, 
  onCancel, 
  onDelete, 
  onContentChange,
  isSaving 
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{resume.filename}</h3>
              <p className="text-sm text-gray-500">
                Uploaded {format(new Date(resume.created_at), 'MMM d, yyyy h:mm a')}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <button
                  onClick={onCancel}
                  className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 flex items-center gap-2"
                >
                  <X className="w-4 h-4" />
                  Cancel
                </button>
                <button
                  onClick={onSave}
                  disabled={isSaving}
                  className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={onEdit}
                  className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 flex items-center gap-2"
                >
                  <Edit3 className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={onDelete}
                  className="px-4 py-2 border border-red-300 text-red-600 font-medium rounded-lg hover:bg-red-50 flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-4">
        {isEditing ? (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Skills</label>
              <textarea
                value={editedContent.skills}
                onChange={(e) => onContentChange({ ...editedContent, skills: e.target.value })}
                className="w-full h-24 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="List your technical skills..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Experience</label>
              <textarea
                value={editedContent.experience}
                onChange={(e) => onContentChange({ ...editedContent, experience: e.target.value })}
                className="w-full h-32 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="Describe your work experience..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Education</label>
              <textarea
                value={editedContent.education}
                onChange={(e) => onContentChange({ ...editedContent, education: e.target.value })}
                className="w-full h-24 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="List your education..."
              />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-2">Skills</h4>
              <p className="text-sm text-gray-600 line-clamp-4">
                {resume.skills || 'No skills extracted'}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-2">Experience</h4>
              <p className="text-sm text-gray-600 line-clamp-4">
                {resume.experience || 'No experience extracted'}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-2">Education</h4>
              <p className="text-sm text-gray-600 line-clamp-4">
                {resume.education || 'No education extracted'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
