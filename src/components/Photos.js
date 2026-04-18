import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ImageIcon, Plus, ArrowLeft, UploadCloud, Trash2 } from 'lucide-react';
import axios from 'axios';
import Alert from './Alert';

const Photos = ({ user, onBack }) => {
  const [photos, setPhotos] = useState([]);
  const [file, setFile] = useState(null);
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null); // { type: 'success', message: '' }
  const fileInputRef = useRef();
  const scrollRef = useRef(null);

  const showAlert = (message, type = 'danger') => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 5000);
  };

  const API_URL = 'http://localhost:5000/api/services/photos';

  const fetchPhotos = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/${user.id}`);
      setPhotos(res.data);
    } catch (err) { console.error(err); }
  }, [user.id, API_URL]);

  useEffect(() => { fetchPhotos(); }, [fetchPhotos]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [photos]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return showAlert("Select a valid image file from your PC first", "warning");
    
    setLoading(true);
    const formData = new FormData();
    formData.append('userId', user.id);
    formData.append('image', file);
    formData.append('caption', caption);

    try {
      await axios.post(`${API_URL}/add`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setFile(null);
      setCaption('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchPhotos();
      setAlert({ type: 'success', message: 'Local Photo Stored Successfully!' });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) { 
        setAlert({ type: 'danger', message: "Upload Error: " + (err.response?.data?.message || err.message) });
    }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this photo from your Cloud?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/services/photo-delete/${id}`);
      setAlert({ type: 'warning', message: "Media removed from Cloud." });
      setTimeout(() => setAlert(null), 3000);
      fetchPhotos();
    } catch (err) { 
        if (err.response?.status === 404) {
            setAlert({ type: 'info', message: "This photo was already removed. Refreshing gallery..." });
            fetchPhotos();
        } else {
            setAlert({ type: 'danger', message: "Delete Error: Record not found or server issue." });
        }
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-outline-light rounded-circle shadow-sm" onClick={onBack}><ArrowLeft /></button>
        <h2 className="text-white mb-0 d-flex align-items-center gap-2 fw-light"><ImageIcon /> Your Gallery</h2>
      </div>

      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <div className="row g-4">
        <div className="col-md-4">
          <div className="glass-card p-4 shadow-lg border border-white border-opacity-20 animate-in">
            <h5 className="mb-4 text-dark font-semibold d-flex align-items-center gap-2">
                <UploadCloud size={20} className="text-primary"/> PC Drive Upload
            </h5>
            <form onSubmit={handleSubmit}>
                <div className="mb-3">
                    <label className="form-label small text-muted font-bold text-uppercase ls-wide">Choose Local Media</label>
                    <input 
                      type="file" 
                      className="form-control" 
                      accept="image/*"
                      ref={fileInputRef}
                      onChange={(e) => setFile(e.target.files[0])} 
                      required 
                    />
                </div>
                <div className="mb-4">
                    <label className="form-label small text-muted font-bold text-uppercase ls-wide">Metadata/Caption</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="Title or description..." 
                      value={caption} 
                      onChange={(e) => setCaption(e.target.value)} 
                    />
                </div>
                <button 
                  className="btn btn-primary w-100 py-3 fw-bold shadow-lg d-flex align-items-center justify-content-center gap-3" 
                  type="submit" 
                  disabled={loading}
                >
                    {loading ? "Persisting..." : <><Plus size={20}/> Save to Drive</>}
                </button>
            </form>
          </div>
        </div>
        <div className="col-md-8">
            <div ref={scrollRef} className="row row-cols-2 row-cols-lg-4 g-3 mt-1 overflow-auto" style={{ maxHeight: '70vh' }}>
                {photos.map(p => (
                    <div key={p._id} className="col">
                        <div className="rounded-4 overflow-hidden shadow-lg bg-white p-1 hover-zoom h-100 d-flex flex-column transition-all border border-light position-relative group">
                            <div className="position-absolute top-0 end-0 p-2 opacity-0 group-hover-opacity-100 transition-all" style={{ zIndex: 5 }}>
                                <button 
                                  onClick={() => handleDelete(p._id)}
                                  className="btn btn-danger btn-sm rounded-circle p-1 shadow-lg border-2 border-white"
                                  title="Delete Photo"
                                >
                                  <Trash2 size={14} />
                                </button>
                            </div>
                            <img src={p.url} alt={p.caption || "iCloud Media"} className="img-fluid rounded-3" style={{ height: '160px', width: '100%', objectFit: 'cover'}} />
                            <div className="p-2 text-dark small text-truncate text-center mt-auto font-semibold">{p.caption || 'Untitled Memory'}</div>
                        </div>
                    </div>
                ))}
            </div>
            {photos.length === 0 && (
                <div className="text-center py-5 text-white text-opacity-50 mt-5">
                    <ImageIcon size={64} className="mb-4 opacity-25" />
                    <h4 className="fw-light">Storage is empty</h4>
                    <p className="small text-uppercase ls-wide">Synchronize your first PC photo to iCloud.</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default Photos;
