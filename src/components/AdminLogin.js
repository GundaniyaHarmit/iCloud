import React, { useState } from 'react';
import { Shield, Lock, User, AlertCircle, Play, Database, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const AdminLogin = () => {
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const API_URL = 'http://127.0.0.1:5000/api/admin';

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API_URL}/login`, { adminId, password });
      localStorage.setItem('adminToken', res.data.token);
      localStorage.setItem('adminId', adminId);
      navigate('/admin-dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot reach server. Ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await axios.post(`${API_URL}/seed`);
      alert(`Success: ${res.data.message}`);
    } catch (err) {
      alert("Error seeding admin: " + (err.response?.data?.message || err.message));
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div id="admin-panel" className="container-fluid vh-100 d-flex justify-content-center align-items-center" style={{ background: '#0f172a' }}>
      <div className="glass-card-dark shadow-lg p-5 w-100 border-0 text-white" style={{ maxWidth: '450px' }}>
        <div className="text-center mb-5">
          <div className="bg-primary rounded-circle d-inline-flex p-3 mb-3 shadow">
            <Shield size={48} className="text-white" />
          </div>
          <h2 className="fw-bold text-white">Admin Console</h2>
          <p className="text-white small">Secure administrative entry for system data</p>
        </div>

        {error && (
          <div className="alert bg-danger text-white border-0 d-flex align-items-center gap-2 py-3 small mb-4 shadow" role="alert">
            <AlertCircle size={18} /> <div>{error}</div>
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="mb-4">
             <label className="form-label small fw-bold text-uppercase text-white ls-wide">Admin Identifier</label>
              <div className="input-group shadow-sm rounded-3 overflow-hidden">
                 <span className="input-group-text bg-transparent border-end-0 text-white" style={{ borderColor: 'rgba(255, 255, 255, 0.2)' }}><User size={18} /></span>
                 <input 
                   type="text" 
                   className="form-control form-control-dark border-start-0 py-2.5" 
                  placeholder="admin"
                  value={adminId} 
                  onChange={(e) => setAdminId(e.target.value)} 
                  required 
                />
             </div>
          </div>
           <div className="mb-5">
              <label className="form-label small fw-bold text-uppercase text-white ls-wide">Password</label>
              <div className="input-group shadow-sm rounded-3 overflow-hidden">
                 <span className="input-group-text bg-transparent border-end-0 text-white" style={{ borderColor: 'rgba(255,255,255,0.2)' }}><Lock size={18} /></span>
                <input 
                  type={showPassword ? "text" : "password"} 
                  className="form-control form-control-dark border-start-0 border-end-0 py-2.5" 
                  placeholder="••••••••"
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  required 
                />
                <span className="input-group-text bg-transparent border-start-0 text-white" style={{ borderColor: 'rgba(255,255,255,0.2)', cursor: 'pointer' }} onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </span>
             </div>
          </div>

          <button type="submit" className="btn btn-primary w-100 py-3 fw-bold shadow-lg d-flex align-items-center justify-content-center gap-2 rounded-3" disabled={loading}>
            {loading ? (
                <>
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    Authenticating...
                </>
            ) : (
                <>
                    <Play size={18} fill="white" /> Secure Data Link
                </>
            )}
          </button>
        </form>
        
        <div className="mt-5 text-center border-top border-secondary pt-4">
            <p className="text-white small mb-3">Database initialization required for first-time setup.</p>
            <button 
                onClick={handleSeed}
                className="btn btn-outline-light w-100 py-2 d-flex align-items-center justify-content-center gap-2 rounded-3 small"
                disabled={seeding}
            >
                <Database size={16} /> {seeding ? 'Initializing...' : 'Seed Database Admin'}
            </button>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
