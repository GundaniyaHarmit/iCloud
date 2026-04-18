import React, { useState, useEffect } from 'react';
import { Cloud, Lock, User, AtSign, CheckCircle, Eye, EyeOff } from 'lucide-react';
import PhoneInput, { parsePhoneNumber } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Alert from './components/Alert';

const Auth = ({ mode, onLogin }) => {
  const [formData, setFormData] = useState({
    fullname: '',
    email: '',
    password: '',
    confirmPassword: '',
    newEmail: '',
    phoneNumber: ''
  });
  const [country, setCountry] = useState(); // Auto-detected or manually selected
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const showAlert = (message, type = 'danger') => {
    setAlert({ message, type });
    if (type === 'success') {
      setTimeout(() => setAlert(null), 5000);
    }
  };

  // Auto-detect country based on IP
  useEffect(() => {
    fetch('https://ipapi.co/json/')
      .then(res => res.json())
      .then(data => {
        if (data.country_code) {
          setCountry(data.country_code);
        }
      })
      .catch(err => console.log("Country detection failed:", err));
  }, []);
  const navigate = useNavigate();

  const API_URL = 'http://localhost:5000/api/auth';

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePhoneChange = (value) => {
    setFormData({ ...formData, phoneNumber: value });
    if (value) {
        try {
            const phone = parsePhoneNumber(value);
            if (phone && phone.country && phone.country !== country) {
                setCountry(phone.country);
            }
        } catch (e) {
            // Ignore parsing errors for incomplete numbers
        }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'register') {
        if (formData.password !== formData.confirmPassword) {
          showAlert("Passwords don't match");
          setLoading(false);
          return;
        }
        const response = await axios.post(`${API_URL}/register`, formData);
        localStorage.setItem('token', response.data.token);
        onLogin(response.data.user);
        showAlert("Registration Successful! Welcome to iCloud.", "success");
        setTimeout(() => navigate('/'), 2000);
      } else if (mode === 'login') {
        const response = await axios.post(`${API_URL}/login`, {
          email: formData.email,
          password: formData.password
        });
        localStorage.setItem('token', response.data.token);
        onLogin(response.data.user);
        navigate('/');
      } else if (mode === 'recover') {
        await axios.post(`${API_URL}/reset-email`, {
          fullname: formData.fullname,
          password: formData.password,
          newEmail: formData.newEmail
        });
        showAlert("Account Recovered! You can now log in with your new email.", "success");
        setTimeout(() => navigate('/login'), 2000);
      }
    } catch (err) {
      showAlert(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid d-flex justify-content-center align-items-center vh-100">
      <div className="glass-card shadow-lg border-0 p-4 w-100" style={{ maxWidth: '400px' }}>
        <div className="text-center mb-4">
          <Cloud size={60} fill="#0076fe" className="mb-3 text-primary" />
          <h2 className="fw-bold text-dark">{mode === 'login' ? 'Sign In to iCloud' : mode === 'register' ? 'Create ID' : 'Account Recovery'}</h2>
          <p className="text-muted small">
            {mode === 'login' ? 'Manage your account and settings' : 
             mode === 'register' ? 'Start your journey with iCloud' : 
             'Forgot your Email ID? Enter your details to set a new one.'}
          </p>
        </div>

        {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

        <form onSubmit={handleSubmit}>
          {(mode === 'register' || mode === 'recover') && (
            <div className="mb-3">
              <label className="form-label small fw-medium">Full Name</label>
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <User size={18} className="text-muted" />
                </span>
                <input
                  type="text"
                  name="fullname"
                  className="form-control border-start-0"
                  placeholder="The name on your account"
                  value={formData.fullname}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div className="mb-3">
              <label className="form-label small fw-medium">Phone Number</label>
              <div className="phone-input-container">
                <style>{`
                  .phone-input-container .PhoneInput {
                    background: rgba(255, 255, 255, 0.5);
                    border: 1px solid rgba(255, 255, 255, 0.3);
                    border-radius: 12px;
                    padding: 4px 12px;
                    display: flex;
                    align-items: center;
                    transition: all 0.3s ease;
                    backdrop-filter: blur(5px);
                  }
                  .phone-input-container .PhoneInput:focus-within {
                    border-color: var(--primary);
                    background: white;
                    box-shadow: 0 0 15px rgba(0, 118, 254, 0.1);
                  }
                  .phone-input-container .PhoneInputInput {
                    border: none;
                    outline: none;
                    background: transparent;
                    flex: 1;
                    font-size: 1rem;
                    padding: 10px 8px;
                    color: #333;
                    font-weight: 500;
                  }
                  .phone-input-container .PhoneInputCountry {
                    margin-right: 12px;
                    display: flex;
                    align-items: center;
                    position: relative;
                  }
                  .phone-input-container .PhoneInputCountryIcon {
                    width: 28px;
                    height: 20px;
                    border-radius: 4px;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                    transition: transform 0.2s;
                  }
                  .phone-input-container .PhoneInput:hover .PhoneInputCountryIcon {
                    transform: scale(1.1);
                  }
                  .phone-input-container .PhoneInputCountrySelect {
                    position: absolute;
                    width: 100%;
                    height: 100%;
                    top: 0;
                    left: 0;
                    opacity: 0;
                    cursor: pointer;
                    z-index: 1;
                  }
                  .phone-input-container .PhoneInputCountryIcon--border {
                     background-color: transparent;
                     box-shadow: none;
                  }
                `}</style>
                <PhoneInput
                  international
                  defaultCountry={country}
                  value={formData.phoneNumber}
                  onChange={handlePhoneChange}
                  placeholder="Enter phone number"
                  className="PhoneInput"
                />
              </div>
              {/* <p className="text-muted tiny mt-1">Country is automatically detected from your location.</p> */}
            </div>
          )}

          {mode !== 'recover' && (
            <div className="mb-3">
              <label className="form-label small fw-medium">User ID</label>
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <AtSign size={18} className="text-muted" />
                </span>
                <input
                  type="email"
                  name="email"
                  className="form-control border-start-0"
                  placeholder="Email ID (email@example.com)"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          )}

          <div className="mb-3">
            <label className="form-label small fw-medium">Password</label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0">
                <Lock size={18} className="text-muted" />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                className="form-control border-start-0 border-end-0"
                placeholder="********"
                value={formData.password}
                onChange={handleChange}
                required
              />
              <span className="input-group-text bg-white border-start-0 text-muted" style={{ cursor: 'pointer' }} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </span>
            </div>
          </div>

          {mode === 'register' && (
            <div className="mb-4">
              <label className="form-label small fw-medium">Confirm Password</label>
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <CheckCircle size={18} className="text-muted" />
                </span>
                <input
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                className="form-control border-start-0 border-end-0"
                placeholder="********"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
              <span className="input-group-text bg-white border-start-0 text-muted" style={{ cursor: 'pointer' }} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </span>
            </div>
          </div>
          )}

          {mode === 'recover' && (
            <div className="mb-4 text-primary">
              <label className="form-label small fw-bold text-uppercase">New Email Address</label>
              <div className="input-group border border-primary rounded-2 shadow-sm">
                <span className="input-group-text bg-white border-end-0 text-primary">
                  <AtSign size={18} />
                </span>
                <input
                  type="email"
                  name="newEmail"
                  className="form-control border-start-0 fw-bold"
                  placeholder="Enter your new email"
                  value={formData.newEmail}
                  onChange={handleChange}
                  required
                />
              </div>
              <p className="tiny text-muted mt-1 px-1">This will become your new User ID.</p>
            </div>
          )}

          <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold shadow" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                Processing...
              </>
            ) : (mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Recover Account')}
          </button>
        </form>

        <div className="text-center mt-4 border-top pt-3 d-flex flex-column gap-2">
          {mode === 'login' ? (
            <>
              <span className="text-muted small">
                Don't have an ID? <button onClick={() => navigate('/register')} className="btn btn-link p-0 small text-decoration-none fw-bold">Create one</button>
              </span>
              <span className="text-muted small">
                Forgot your email? <button onClick={() => navigate('/recover')} className="btn btn-link p-0 small text-decoration-none fw-bold text-info">Recover Account</button>
              </span>
            </>
          ) : (
            <span className="text-muted small">
              Remember your account? <button onClick={() => navigate('/login')} className="btn btn-link p-0 small text-decoration-none fw-bold">Sign in</button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
