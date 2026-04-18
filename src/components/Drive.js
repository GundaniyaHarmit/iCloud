import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Cloud, ArrowLeft, File as FileIcon, UploadCloud, Database, Trash2, Download } from 'lucide-react';
import axios from 'axios';

const Drive = ({ user, onBack }) => {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef(null);
  const scrollRef = useRef(null);

  const API_URL = 'http://localhost:5000/api/services/files';
  const MAX_FILE_SIZE = 1000 * 1024 * 1024; // 1GB

  const fetchFiles = useCallback(async () => {
    if (!user || (!user.id && !user._id)) return;
    try {
      const vid = user.id || user._id;
      const res = await axios.get(`${API_URL}/${vid}`);
      setFiles(res.data);
    } catch (err) { console.error("Fetch Error:", err); }
  }, [user]);

  useEffect(() => { fetchFiles(); }, [fetchFiles]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [files]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.size > MAX_FILE_SIZE) {
      alert("File is too large. Maximum size is 1GB.");
      e.target.value = '';
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user || (!user.id && !user._id)) return alert("User session not found. Please log in again.");
    if (!selectedFile) return alert("Please select a file first.");
    
    setLoading(true);
    setUploadProgress(0);
    
    const formData = new FormData();
    formData.append('userId', user.id || user._id);
    formData.append('file', selectedFile);
    formData.append('caption', caption);

    try {
      await axios.post(`${API_URL}/add`, formData, {
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      });
      setSelectedFile(null);
      setCaption('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchFiles();
    } catch (err) { 
      console.error("[AXIOS ERROR]", err);
      const serverMsg = err.response?.data?.message || err.response?.data?.details;
      const errorMsg = serverMsg || err.message || "An unknown error occurred during upload.";
      alert("Upload Failed: " + errorMsg); 
    }
    finally { 
      setLoading(false); 
      setUploadProgress(0);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Purge this file from iCloud Drive?")) return;
    try {
      await axios.delete(`${API_URL}/${id}`);
      fetchFiles();
    } catch (err) { console.error("Delete File Error:", err); }
  };

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-outline-light rounded-circle shadow-sm" onClick={onBack} title="Go Back"><ArrowLeft size={18}/></button>
        <h2 className="text-white mb-0 d-flex align-items-center gap-3 fw-light font-monosans"><Cloud size={32} /> iCloud Drive</h2>
      </div>

      <div className="row g-4 mt-2">
        <div className="col-lg-4">
          <div className="glass-card shadow-lg p-4">
            <h5 className="mb-4 text-dark font-semibold"><UploadCloud size={20} className="text-primary me-2" /> Upload to local Drive</h5>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label small text-muted">Select a file (Max 1GB)</label>
                <input 
                  ref={fileInputRef}
                  type="file" 
                  className="form-control shadow-sm" 
                  onChange={handleFileChange}
                  disabled={loading}
                />
              </div>
              <div className="mb-4">
                <label className="form-label small text-muted">Caption / Details</label>
                <input 
                  type="text" 
                  className="form-control shadow-sm" 
                  placeholder="e.g. Work Document, Personal PDF..."
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  disabled={loading}
                />
              </div>
              
              {loading && (
                <div className="mb-3">
                  <div className="d-flex justify-content-between mb-1 small">
                    <span className="text-muted">Uploading...</span>
                    <span className="fw-bold text-primary">{uploadProgress}%</span>
                  </div>
                  <div className="progress" style={{ height: '8px', borderRadius: '4px' }}>
                    <div 
                      className="progress-bar progress-bar-striped progress-bar-animated" 
                      role="progressbar" 
                      style={{ width: `${uploadProgress}%` }}
                      aria-valuenow={uploadProgress} 
                      aria-valuemin="0" 
                      aria-valuemax="100"
                    ></div>
                  </div>
                </div>
              )}

              <button 
                className="btn btn-primary w-100 py-2.5 fw-semibold d-flex align-items-center justify-content-center gap-2 shadow" 
                type="submit" 
                disabled={loading || !selectedFile}
              >
                {loading ? (
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                ) : <UploadCloud size={18} />}
                {loading ? 'Processing...' : 'Upload File'}
              </button>
            </form>
          </div>
        </div>
        <div className="col-lg-8">
          <div ref={scrollRef} className="glass-card shadow-lg p-4 h-100 overflow-auto" style={{ maxHeight: '600px' }}>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h5 className="mb-0 text-dark font-semibold"><Database size={20} className="text-primary me-2" /> Storage</h5>
                <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25">{files.length} Files</span>
            </div>
            
            <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3 mt-1">
                {files.length === 0 && (
                    <div className="col-12 text-center py-5 text-muted">
                        <FileIcon size={48} className="mb-3 opacity-20" />
                        <p>No files uploaded yet.</p>
                    </div>
                )}
                {files.map(f => (
                  <div key={f._id} className="col">
                      <div className="p-3 bg-white bg-opacity-70 rounded-4 border shadow-sm text-center position-relative group-hover-parent h-100 d-flex flex-column align-items-center">
                         <div className="d-flex gap-1 position-absolute top-0 end-0 p-2">
                            {f.url && (
                                <a 
                                    href={f.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="btn btn-link text-primary p-0 border-0"
                                    title="Download"
                                    download
                                >
                                    <Download size={14} />
                                </a>
                            )}
                            <button 
                              onClick={() => handleDelete(f._id)}
                              className="btn btn-link text-danger p-0 border-0"
                              title="Delete File"
                            >
                              <Trash2 size={14} />
                            </button>
                         </div>
                         <div className="mb-2 mt-2">
                            <FileIcon size={48} className="text-primary opacity-50" />
                          </div>
                         <div className="fw-bold text-dark text-truncate small w-100 px-1" title={f.name}>{f.name}</div>
                         {f.caption && (
                             <div className="text-primary small text-truncate w-100 mb-1" style={{ fontSize: '0.7rem' }}>{f.caption}</div>
                         )}
                         <div className="text-muted mt-auto" style={{ fontSize: '0.6rem'}}>
                            {f.size || 'N/A'} • {new Date(f.createdAt).toLocaleDateString()}
                         </div>
                      </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .group-hover-parent:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 20px rgba(0,0,0,0.1) !important;
            transition: all 0.3s ease;
        }
        .font-monosans {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        }
      `}</style>
    </div>
  );
};

export default Drive;
