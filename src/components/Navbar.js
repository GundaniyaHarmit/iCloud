import React from 'react';
import { Cloud, LogOut, User as UserIcon, Palette } from 'lucide-react';
import { Link } from 'react-router-dom';

const Navbar = ({ user, onLogout, theme, setTheme }) => {
  if (!user) return null;

  const themes = [
    { name: 'Emerald', value: 'linear-gradient(135deg, #1d976c 0%, #93f9b9 100%)' },
    { name: 'Ocean', value: 'linear-gradient(135deg, #0076fe 0%, #73a5ff 100%)' },
    { name: 'Sunset', value: 'linear-gradient(135deg, #f12711 0%, #f5af19 100%)' },
    { name: 'Purple', value: 'linear-gradient(135deg, #6a11cb 0%, #2575fc 100%)' },
    { name: 'Midnight', value: 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)' },
  ];

  return (
    <nav className="navbar navbar-expand-lg border-bottom border-light border-opacity-10 py-3 px-md-5" style={{ background: 'rgba(255, 255, 255, 0.2)', position: 'relative', zIndex: 1050 }}>
      <div className="container-fluid">
        <Link className="navbar-brand text-white fw-bold d-flex align-items-center gap-2" to="/">
          <Cloud size={28} /> iCloud
        </Link>

        {/* <div className="navbar-nav me-auto">
          <Link className="nav-link text-white d-flex align-items-center gap-2" to="/chat">
            <MessageSquare size={20} /> Chat
          </Link>
        </div> */}

        <div className="d-flex align-items-center gap-3 ms-auto">
          {/* Theme Selector */}
          {setTheme && (
            <div className="dropdown">
              <button className="btn btn-outline-light rounded-circle p-2 d-flex align-items-center justify-content-center" data-bs-toggle="dropdown" title="Change Theme">
                <Palette size={18} />
              </button>
              <div className="dropdown-menu dropdown-menu-end shadow-lg border-0 rounded-4 p-3" style={{ minWidth: '220px' }}>
                <h6 className="dropdown-header px-1 text-dark fw-bold mb-2">Change Color Theme</h6>
                <div className="d-flex flex-wrap gap-2 px-1">
                  {themes.map((t) => (
                    <div 
                      key={t.name}
                      onClick={() => setTheme(t.value)}
                      className={`rounded-circle shadow-sm border ${theme === t.value ? 'border-primary border-3' : 'border-white border-2'}`}
                      style={{ 
                        height: '35px', 
                        width: '35px',
                        background: t.value, 
                        cursor: 'pointer',
                        transform: theme === t.value ? 'scale(1.1)' : 'scale(1)',
                        transition: 'all 0.2s ease'
                      }}
                      title={t.name}
                    />
                  ))}
                  <div className="w-100 mt-2">
                    <label className="small fw-bold text-muted mb-1">Custom Color</label>
                    <input 
                      type="color" 
                      className="form-control form-control-color w-100" 
                      style={{ height: '35px', borderRadius: '8px' }}
                      onChange={(e) => setTheme(e.target.value)} 
                      title="Choose custom color" 
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="d-flex align-items-center gap-2 px-3 py-1 bg-white bg-opacity-25 rounded-pill small">
            {user.profilePhoto ? (
              <img src={user.profilePhoto} alt="Profile" className="rounded-circle" style={{ width: '24px', height: '24px', objectFit: 'cover' }} />
            ) : (
              <UserIcon size={16} />
            )}
            <span>{user.fullname}</span>
          </div>
          <button
            onClick={onLogout}
            className="btn btn-outline-light rounded-pill px-3 py-1 small d-flex align-items-center gap-2"
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;