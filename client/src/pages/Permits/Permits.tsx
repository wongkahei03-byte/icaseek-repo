import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, FileText, Clock, CheckCircle, XCircle, Eye, Upload, Download, Trash2, Paperclip } from 'lucide-react';
import { permitEndpoints } from '../../services/api';
import toast from 'react-hot-toast';

interface Permit {
  id: number;
  permit_type: string;
  purpose: string;
  status: 'pending' | 'approved' | 'rejected';
  requested_at: string;
  processed_at?: string;
  notes?: string;
  file_path?: string;
  processor_first_name?: string;
  processor_last_name?: string;
  attachments?: Array<{
    id: number;
    filename: string;
    original_name: string;
    file_size: number;
    uploaded_at: string;
  }>;
}

const Permits: React.FC = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedPermit, setSelectedPermit] = useState<Permit | null>(null);
  const [filters, setFilters] = useState({
    status: '',
    type: ''
  });

  const queryClient = useQueryClient();

  // Fetch permits
  const { data: permitsData, isLoading } = useQuery(
    ['permits', filters],
    () => permitEndpoints.getPermits(filters),
    {
      keepPreviousData: true,
    }
  );

  // Create permit mutation
  const createPermitMutation = useMutation(permitEndpoints.createPermit, {
    onSuccess: () => {
      queryClient.invalidateQueries(['permits']);
      setShowCreateModal(false);
      toast.success('Permit request submitted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to submit permit request');
    },
  });

  // Upload file mutation
  const uploadFileMutation = useMutation(permitEndpoints.uploadFile, {
    onSuccess: () => {
      queryClient.invalidateQueries(['permits']);
      toast.success('File uploaded successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to upload file');
    },
  });

  // Delete file mutation
  const deleteFileMutation = useMutation(permitEndpoints.deleteFile, {
    onSuccess: () => {
      queryClient.invalidateQueries(['permits']);
      toast.success('File deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete file');
    },
  });

  const handleCreatePermit = (formData: any) => {
    createPermitMutation.mutate(formData);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">Approved</span>;
      case 'rejected':
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">Rejected</span>;
      default:
        return <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">Pending</span>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-yellow-500" />;
    }
  };

  const formatPermitType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Permits & Documents</h1>
          <p className="text-gray-600">Request and track your permits and documents</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center"
        >
          <Plus className="h-5 w-5 mr-2" />
          Request Permit
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type
            </label>
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              <option value="exam_permit">Exam Permit</option>
              <option value="clearance">Clearance</option>
              <option value="enrollment_form">Enrollment Form</option>
              <option value="transcript">Transcript</option>
              <option value="certificate">Certificate</option>
            </select>
          </div>
        </div>
      </div>

      {/* Permits List */}
      <div className="bg-white rounded-lg shadow">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="loading-spinner h-8 w-8"></div>
          </div>
        ) : permitsData?.data?.permits?.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No permits found</h3>
            <p className="text-gray-600">You haven't requested any permits yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {permitsData?.data?.permits?.map((permit: Permit) => (
              <div key={permit.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    {getStatusIcon(permit.status)}
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {formatPermitType(permit.permit_type)}
                      </h3>
                      <p className="text-sm text-gray-600">{permit.purpose}</p>
                      <p className="text-xs text-gray-500">
                        Requested: {new Date(permit.requested_at).toLocaleDateString()}
                      </p>
                      {permit.attachments && permit.attachments.length > 0 && (
                        <div className="flex items-center mt-2">
                          <Paperclip className="h-4 w-4 text-gray-400 mr-1" />
                          <span className="text-xs text-gray-500">
                            {permit.attachments.length} attachment(s)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    {getStatusBadge(permit.status)}
                    <button
                      onClick={() => setSelectedPermit(permit)}
                      className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <Eye className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Permit Modal */}
      {showCreateModal && (
        <CreatePermitModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreatePermit}
          isLoading={createPermitMutation.isLoading}
        />
      )}

      {/* View Permit Modal */}
      {selectedPermit && (
        <ViewPermitModal
          permit={selectedPermit}
          onClose={() => setSelectedPermit(null)}
          onUploadFile={uploadFileMutation.mutate}
          onDeleteFile={deleteFileMutation.mutate}
          isUploading={uploadFileMutation.isLoading}
          isDeleting={deleteFileMutation.isLoading}
        />
      )}
    </div>
  );
};

// Create Permit Modal Component
const CreatePermitModal: React.FC<{
  onClose: () => void;
  onSubmit: (data: any) => void;
  isLoading: boolean;
}> = ({ onClose, onSubmit, isLoading }) => {
  const [formData, setFormData] = useState({
    permitType: '',
    purpose: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Request New Permit</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Permit Type
            </label>
            <select
              value={formData.permitType}
              onChange={(e) => setFormData({ ...formData, permitType: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select permit type</option>
              <option value="exam_permit">Exam Permit</option>
              <option value="clearance">Clearance</option>
              <option value="enrollment_form">Enrollment Form</option>
              <option value="transcript">Transcript</option>
              <option value="certificate">Certificate</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Purpose
            </label>
            <textarea
              value={formData.purpose}
              onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Please describe the purpose of this permit request..."
              required
            />
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              disabled={isLoading}
            >
              {isLoading ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// View Permit Modal Component
const ViewPermitModal: React.FC<{
  permit: Permit;
  onClose: () => void;
  onUploadFile: (data: any) => void;
  onDeleteFile: (fileId: number) => void;
  isUploading: boolean;
  isDeleting: boolean;
}> = ({ permit, onClose, onUploadFile, onDeleteFile, isUploading, isDeleting }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      
      if (!allowedTypes.includes(file.type)) {
        toast.error('Please select a valid file type (PDF, DOC, DOCX, JPG, PNG)');
        return;
      }

      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleFileUpload = () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('permit_id', permit.id.toString());

    onUploadFile(formData);
    setSelectedFile(null);
    setShowUploadForm(false);
  };

  const handleFileDownload = (attachment: any) => {
    // Create download link
    const link = document.createElement('a');
    link.href = `/api/permits/${permit.id}/files/${attachment.id}/download`;
    link.download = attachment.original_name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Permit Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XCircle className="h-6 w-6" />
          </button>
        </div>
        
        <div className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Type</label>
              <p className="text-gray-900">{permit.permit_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Status</label>
              <div className="flex items-center space-x-2">
                {permit.status === 'approved' && <CheckCircle className="h-5 w-5 text-green-500" />}
                {permit.status === 'rejected' && <XCircle className="h-5 w-5 text-red-500" />}
                {permit.status === 'pending' && <Clock className="h-5 w-5 text-yellow-500" />}
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                  permit.status === 'approved' ? 'bg-green-100 text-green-800' :
                  permit.status === 'rejected' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {permit.status.charAt(0).toUpperCase() + permit.status.slice(1)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Requested Date</label>
              <p className="text-gray-900">{new Date(permit.requested_at).toLocaleDateString()}</p>
            </div>

            {permit.processed_at && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Processed Date</label>
                <p className="text-gray-900">{new Date(permit.processed_at).toLocaleDateString()}</p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Purpose</label>
            <p className="text-gray-900">{permit.purpose}</p>
          </div>

          {(permit.processor_first_name || permit.processorFirstName) && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Processed By</label>
              <p className="text-gray-900">{permit.processor_first_name || permit.processorFirstName} {permit.processor_last_name || permit.processorLastName}</p>
            </div>
          )}

          {permit.notes && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Notes</label>
              <p className="text-gray-900">{permit.notes}</p>
            </div>
          )}

          {/* File Attachments */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-medium text-gray-900">Attachments</h3>
              {permit.status === 'pending' && (
                <button
                  onClick={() => setShowUploadForm(!showUploadForm)}
                  className="bg-blue-600 text-white px-3 py-1 rounded-md hover:bg-blue-700 transition-colors flex items-center text-sm"
                >
                  <Upload className="h-4 w-4 mr-1" />
                  Upload File
                </button>
              )}
            </div>

            {/* Upload Form */}
            {showUploadForm && (
              <div className="border border-gray-200 rounded-lg p-4 mb-4">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Upload New File</h4>
                <div className="space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileSelect}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {selectedFile && (
                    <div className="flex items-center justify-between bg-gray-50 p-3 rounded-md">
                      <div className="flex items-center">
                        <Paperclip className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-700">{selectedFile.name}</span>
                        <span className="text-xs text-gray-500 ml-2">
                          ({formatFileSize(selectedFile.size)})
                        </span>
                      </div>
                      <button
                        onClick={() => setSelectedFile(null)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                  <div className="flex justify-end space-x-2">
                    <button
                      onClick={() => {
                        setShowUploadForm(false);
                        setSelectedFile(null);
                      }}
                      className="px-3 py-1 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleFileUpload}
                      disabled={!selectedFile || isUploading}
                      className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm"
                    >
                      {isUploading ? 'Uploading...' : 'Upload'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* File List */}
            {permit.attachments && permit.attachments.length > 0 ? (
              <div className="space-y-2">
                {permit.attachments.map((attachment) => (
                  <div key={attachment.id} className="flex items-center justify-between bg-gray-50 p-3 rounded-md">
                    <div className="flex items-center">
                      <Paperclip className="h-4 w-4 text-gray-400 mr-2" />
                      <div>
                        <p className="text-sm font-medium text-gray-700">{attachment.original_name}</p>
                        <p className="text-xs text-gray-500">
                          {formatFileSize(attachment.file_size)} • 
                          {new Date(attachment.uploaded_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleFileDownload(attachment)}
                        className="p-1 text-blue-600 hover:text-blue-800"
                        title="Download file"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      {permit.status === 'pending' && (
                        <button
                          onClick={() => onDeleteFile(attachment.id)}
                          disabled={isDeleting}
                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
                          title="Delete file"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Paperclip className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                <p>No attachments uploaded yet</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end mt-6">
          <button 
            onClick={onClose} 
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default Permits;