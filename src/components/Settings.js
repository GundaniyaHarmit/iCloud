import React, { useState, useRef } from 'react';
import { Settings as SettingsIcon, User, ArrowLeft, Save, AtSign, Camera, UploadCloud, Trash2, Palette } from 'lucide-react';
import axios from 'axios';
import Alert from './Alert';

const Settings = ({ user, onBack, onUpdate, theme, setTheme }) => {
  const [fullname, setFullname] = useState(user.fullname);
  const [email, setEmail] = useState(user.email);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(user.profilePhoto || '');
  const [loading, setLoading] = useState(false);
  const [color1, setColor1] = useState('#1d976c');
  const [color2, setColor2] = useState('#93f9b9');
  const [alert, setAlert] = useState(null);
  const fileInputRef = useRef();

  const showAlert = (message, type = 'danger') => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 5000);
  };
  
  const themes = [
    { name: 'Emerald', value: 'linear-gradient(135deg, #1d976c 0%, #93f9b9 100%)' },
    { name: 'Ocean', value: 'linear-gradient(135deg, #0076fe 0%, #73a5ff 100%)' },
    { name: 'Sunset', value: 'linear-gradient(135deg, #f12711 0%, #f5af19 100%)' },
    { name: 'Purple', value: 'linear-gradient(135deg, #6a11cb 0%, #2575fc 100%)' },
    { name: 'Midnight', value: 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)' },
  ];

  const API_URL = 'http://localhost:5000/api/auth';

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
        setFile(selected);
        setPreview(URL.createObjectURL(selected));
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append('fullname', fullname);
    formData.append('email', email);
    formData.append('theme', theme);
    if (file) {
      formData.append('profilePhoto', file);
    } else {
      formData.append('profilePhoto', user.profilePhoto || '');
    }

    try {
      const response = await axios.put(`${API_URL}/update/${user.id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      onUpdate(response.data);
      showAlert("Profile Saved on Local Disk Successfully!", "success");
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) { 
        showAlert("Error updating profile: " + (err.response?.data?.message || err.message)); 
    } finally { setLoading(false); }
  };

  const handleDeleteAccount = async () => {
    const confirmation = window.confirm("!!! NUCLEAR WARNING !!!\n\nAre you sure you want to PERMANENTLY DELETE your account? This will erase all your photos, notes, calendar events, files, and mail history from our servers. This action cannot be undone.");
    if (!confirmation) return;

    const finalPass = window.confirm("Final check: Are you absolutely sure?");
    if (!finalPass) return;

    try {
        setLoading(true);
        await axios.delete(`${API_URL}/delete/${user.id}`);
        showAlert("Your account and all associated data have been purged successfully.", "success");
        localStorage.clear();
        setTimeout(() => window.location.href = '/', 2000); // Nuclear redirect to login
    } catch (err) {
        showAlert("Nuclear Purge Failed: " + (err.response?.data?.message || err.message));
        setLoading(false);
    }
  };

  return (
    <div className="container py-4 position-relative">
      <div className="position-absolute top-0 start-50 translate-middle-x p-3 w-100" style={{ zIndex: 11000, maxWidth: '500px' }}>
          {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}
      </div>
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-outline-light rounded-circle shadow-sm" onClick={onBack}><ArrowLeft /></button>
        <h2 className="text-white mb-0 d-flex align-items-center gap-2 font-light"><SettingsIcon /> Account Settings</h2>
      </div>

      <div className="row justify-content-center mt-4">
        <div className="col-md-7 col-lg-6">
          <div className="glass-card shadow-lg p-5 border border-white border-opacity-10">
            <div className="text-center mb-5">
                <div className="position-relative d-inline-block shadow-lg rounded-circle" onClick={() => fileInputRef.current.click()} style={{ cursor: 'pointer' }}>
                    {preview ? (
                        <img src={preview} alt="Profile" className="rounded-circle" style={{ width: '130px', height: '130px', objectFit: 'cover', border: '5px solid white' }} />
                    ) : (
                        <div className="bg-primary rounded-circle d-inline-flex p-4 text-white shadow" style={{ width: '130px', height: '130px', alignItems: 'center', justifyContent: 'center' }}>
                            <User size={64} />
                        </div>
                    )}
                    <div className="position-absolute bottom-0 end-0 bg-white rounded-circle p-2 shadow-sm border">
                        <Camera size={18} className="text-primary" />
                    </div>
                </div>
                <h4 className="fw-bold text-dark mt-4 mb-1">{user.fullname}</h4>
                <p className="text-muted small ls-wide">{user.email}</p>
            </div>

            <form onSubmit={handleUpdate}>
              <input 
                type="file" 
                hidden 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*"
              />

              <div className="mb-4">
                <label className="form-label small fw-bold text-uppercase text-muted ls-wide">Full Display Name</label>
                <div className="input-group shadow-sm rounded-4 overflow-hidden border">
                    <span className="input-group-text bg-white border-0 text-muted px-4"><User size={18} /></span>
                    <input type="text" className="form-control border-0 py-3" value={fullname} onChange={(e) => setFullname(e.target.value)} required />
                </div>
              </div>

              <div className="mb-4 p-4 rounded-4 bg-light bg-opacity-50 border border-dashed text-center" onClick={() => fileInputRef.current.click()} style={{ cursor: 'pointer' }}>
                  <UploadCloud size={32} className="text-primary opacity-50 mb-2" />
                  <div className="small fw-bold text-dark">Click to select new Profile Photo</div>
                  <div className="text-muted tiny mt-1">Upload from your local drive</div>
              </div>

              <div className="mb-4">
                <label className="form-label small fw-bold text-uppercase text-muted ls-wide">Connected Email</label>
                <div className="input-group shadow-sm rounded-4 overflow-hidden border">
                    <span className="input-group-text bg-white border-0 text-muted px-4"><AtSign size={18} /></span>
                    <input type="email" className="form-control border-0 py-3" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
              </div>

              <div className="mb-5 border-top pt-4">
                <label className="form-label small fw-bold text-uppercase text-muted ls-wide d-flex align-items-center gap-2 mb-3">
                  <Palette size={16} className="text-primary"/> Dashboard Appearance
                </label>
                <div className="row g-3">
                  {themes.map((t) => (
                    <div key={t.name} className="col-2">
                      <div 
                        onClick={() => setTheme(t.value)}
                        className={`rounded-circle shadow-sm border ${theme === t.value ? 'border-primary border-4' : 'border-white border-2'}`}
                        style={{ 
                          height: '40px', 
                          width: '40px',
                          background: t.value, 
                          cursor: 'pointer',
                          transform: theme === t.value ? 'scale(1.2)' : 'scale(1)',
                          transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                        }}
                        title={t.name}
                      />
                    </div>
                  ))}
                  <div className="col-12 mt-4">
                    <div className="glass-card bg-white bg-opacity-40 p-3 rounded-4 border">
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <span className="small fw-bold text-dark text-uppercase ls-wide">Custom Gradient Mixer</span>
                        <div className="d-flex gap-2">
                           <span className="badge bg-dark font-monospace small">{color1}</span>
                           <span className="badge bg-dark font-monospace small">{color2}</span>
                        </div>
                      </div>
                      
                      <div className="row g-3 align-items-center">
                        <div className="col-auto">
                           <div className="position-relative" style={{ height: '45px', width: '45px' }}>
                              <input 
                                type="color" 
                                className="position-absolute opacity-0 w-100 h-100" 
                                style={{ cursor: 'pointer', zIndex: 2 }}
                                value={color1}
                                onChange={(e) => {
                                  setColor1(e.target.value);
                                  setTheme(`linear-gradient(135deg, ${e.target.value} 0%, ${color2} 100%)`);
                                }}
                              />
                              <div className="rounded-circle border border-2 border-white shadow-sm w-100 h-100" style={{ background: color1 }} />
                           </div>
                        </div>
                        
                        <div className="col text-center">
                           <div className="h-2px bg-dark opacity-10 w-100 rounded"></div>
                        </div>

                        <div className="col-auto">
                           <div className="position-relative" style={{ height: '45px', width: '45px' }}>
                              <input 
                                type="color" 
                                className="position-absolute opacity-0 w-100 h-100" 
                                style={{ cursor: 'pointer', zIndex: 2 }}
                                value={color2}
                                onChange={(e) => {
                                  setColor2(e.target.value);
                                  setTheme(`linear-gradient(135deg, ${color1} 0%, ${e.target.value} 100%)`);
                                }}
                              />
                              <div className="rounded-circle border border-2 border-white shadow-sm w-100 h-100" style={{ background: color2 }} />
                           </div>
                        </div>

                        <div className="col-12 mt-3">
                           <div 
                             className="rounded-4 border border-white border-2 shadow-sm" 
                             style={{ 
                               height: '60px', 
                               background: `linear-gradient(135deg, ${color1} 0%, ${color2} 100%)`,
                               cursor: 'pointer'
                             }}
                             onClick={() => setTheme(`linear-gradient(135deg, ${color1} 0%, ${color2} 100%)`)}
                           >
                             <div className="d-flex h-100 align-items-center justify-content-center text-white small fw-bold text-shadow">
                                Preview Mixed Gradient
                             </div>
                           </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>




              <button className="btn btn-primary w-100 py-3 rounded-4 shadow-lg d-flex align-items-center justify-content-center gap-3 fw-bold mb-4" type="submit" disabled={loading}>
                 <Save size={20} /> {loading ? 'Saving to Drive...' : 'Save All Changes'}
              </button>

              <div className="mt-5 border-top pt-4">
                  <p className="text-muted small mb-3">Privacy & Data Management</p>
                  <button 
                    type="button" 
                    onClick={handleDeleteAccount}
                    className="btn btn-outline-danger w-100 py-3 rounded-4 d-flex align-items-center justify-content-center gap-2 small fw-bold"
                    disabled={loading}
                  >
                      <Trash2 size={18} /> Permanently Delete Account
                  </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
