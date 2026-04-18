import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Users, Mail, ImageIcon, StickyNote, Calendar, Cloud,
  Database, LogOut, Shield, Trash2, Plus, X, Search, Save, Edit
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const [data, setData] = useState({ admins: [], users: [], mails: [], photos: [], notes: [], events: [], files: [], contacts: [] });
  const [activeTab, setActiveTab] = useState('admins');
  const [loading, setLoading] = useState(true);
  const [adminName, setAdminName] = useState('Admin');
  const scrollRef = useRef(null);

  // Creation States
  const [showAddForm, setShowAddForm] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ adminId: '', password: '' });
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [newRecord, setNewRecord] = useState({ userId: '', title: '', content: '', url: '', caption: '', date: '', location: '', name: '', type: '', email: '', phone: '', fullname: '', password: '', phoneNumber: '', recipient: '', subject: '', body: '' });

  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    try {
      const res = await axios.get('http://127.0.0.1:5000/api/admin/data');
      setData(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to fetch admin data from 127.0.0.1:5000");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const storedAdminId = localStorage.getItem('adminId');
    if (!token) {
      navigate('/admin');
      return;
    }
    if (storedAdminId) setAdminName(storedAdminId);
    fetchData();
  }, [navigate, fetchData]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeTab, data]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminId');
    navigate('/admin');
  };

  const resetForm = () => {
    setShowAddForm(false);
    setEditingAdmin(null);
    setEditingRecord(null);
    setNewAdmin({ adminId: '', password: '' });
    setNewRecord({ userId: '', title: '', content: '', url: '', caption: '', date: '', location: '', name: '', type: '', email: '', phone: '', fullname: '', password: '', phoneNumber: '', recipient: '', subject: '', body: '' });
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    try {
      if (editingAdmin) {
        await axios.put(`http://127.0.0.1:5000/api/admin/update/${editingAdmin._id}`, newAdmin);
        alert("Admin Updated Successfully!");
        // Update local info if current admin edited themselves
        if (localStorage.getItem('adminId') === editingAdmin.adminId) {
          localStorage.setItem('adminId', newAdmin.adminId);
          setAdminName(newAdmin.adminId);
        }
      } else {
        await axios.post('http://127.0.0.1:5000/api/admin/add', newAdmin);
        alert("Admin Added Successfully!");
      }
      resetForm();
      fetchData();
    } catch (err) { alert(err.response?.data?.message || "Failed to process admin"); }
  };

  const handleAddRecord = async (e) => {
    e.preventDefault();
    try {
      let endpoint = ''; 
      let payload = { ...newRecord };

      if (editingRecord) {
        endpoint = `http://127.0.0.1:5000/api/admin/${activeTab}/update/${editingRecord._id}`;
        await axios.put(endpoint, payload);
        alert("Record Updated Successfully!");
      } else {
        switch (activeTab) {
          case 'photos': endpoint = 'http://127.0.0.1:5000/api/services/photos/add'; break;
          case 'notes': endpoint = 'http://127.0.0.1:5000/api/services/notes/add'; break;
          case 'events': endpoint = 'http://127.0.0.1:5000/api/services/events/add'; break;
          case 'files': endpoint = 'http://127.0.0.1:5000/api/services/files/add'; break;
          case 'contacts': endpoint = 'http://127.0.0.1:5000/api/contacts/add'; break;
          case 'users': endpoint = 'http://127.0.0.1:5000/api/admin/users/add'; break;
          case 'mails': 
            endpoint = 'http://127.0.0.1:5000/api/mail/send'; 
            payload.senderId = newRecord.userId;
            break;
          default: break;
        }
        if (!endpoint) return;
        await axios.post(endpoint, payload);
        alert("Record Created Successfully!");
      }
      resetForm();
      fetchData();
    } catch (err) { alert(err.response?.data?.message || "Failed to process record"); }
  };

  const handleDeleteRecord = async (collection, id) => {
    if (!window.confirm(`Are you sure you want to delete this record from ${collection}?`)) return;
    const route = collection === 'admins' ? 'delete' : `${collection}/delete`;
    const url = `http://127.0.0.1:5000/api/admin/${route}/${id}`;
    try {
      await axios.delete(url);
      fetchData();
    } catch (err) { alert(err.response?.data?.message || "Failed to delete record"); }
  };

  const tabs = [
    { id: 'admins', label: 'Admins', icon: <Shield size={18} /> },
    { id: 'users', label: 'Users', icon: <Users size={18} /> },
    { id: 'mails', label: 'Mails', icon: <Mail size={18} /> },
    { id: 'photos', label: 'Photos', icon: <ImageIcon size={18} /> },
    { id: 'notes', label: 'Notes', icon: <StickyNote size={18} /> },
    { id: 'events', label: 'Events', icon: <Calendar size={18} /> },
    { id: 'files', label: 'iCloud Drive', icon: <Cloud size={18} /> },
    { id: 'contacts', label: 'Contacts', icon: <Users size={18} /> },
  ];

  if (loading) return <div className="text-center py-5 mt-5 h3">Loading Console...</div>;

  return (
    <div id="admin-panel" className="container-fluid min-vh-100 p-0 d-flex text-white" style={{ background: '#0f172a' }}>
      {/* Sidebar */}
      <div className="p-4 border-end border-secondary" style={{ width: '280px', background: 'rgba(0,0,0,0.2)' }}>
        <h4 className="mb-5 d-flex align-items-center gap-3 text-white fw-bold">
          <Database size={24} /> Admin Dash
        </h4>

        <div className="d-flex flex-column gap-2 mb-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); resetForm(); }}
              className={`btn w-100 text-start d-flex align-items-center gap-3 py-3 px-4 rounded-3 border-0 transition-all admin-sidebar-link ${activeTab === tab.id ? 'btn-primary text-white shadow fw-bold' : 'btn-outline-light'}`}
            >
              {tab.icon} {tab.label}
              <span className="badge bg-dark ms-auto">{data[tab.id]?.length || 0}</span>
            </button>
          ))}
        </div>

        <button
          onClick={handleLogout}
          className="btn btn-outline-dark w-100 mt-auto d-flex align-items-center gap-3 py-3 px-4 rounded-3 border-0 admin-sidebar-link text-white"
        >
          <LogOut size={18} /> Logout
        </button>
      </div>

      {/* Main Content */}
      <div ref={scrollRef} className="flex-grow-1 p-5 overflow-auto" style={{ maxHeight: '100vh' }}>
        <header className="mb-5 d-flex justify-content-between align-items-end">
          <div>
            <h1 className="fw-bold mb-1 text-capitalize">Welcome back, {adminName}😎</h1>
            <p className="text-white small">Central access to iCloud MongoDB Storage</p>
          </div>
          <div className="p-3 rounded-4 shadow-sm border border-secondary d-flex gap-4" style={{ background: 'rgba(255,255,255,0.05)' }}>
            <div className="text-center px-4 border-end border-secondary"><div className="small text-white mb-1 ls-wide">Users</div><div className="h4 fw-bold mb-0">{data.users.length}</div></div>
            <div className="text-center px-4"><div className="small text-white mb-1 ls-wide">Records</div><div className="h4 fw-bold mb-0 text-white">{Object.values(data).reduce((acc, curr) => acc + (curr?.length || 0), 0)}</div></div>
          </div>
        </header>

        {/* Action Toolbar */}
        <div className="mb-4">
          {!showAddForm ? (
            ['admins', 'users', 'mails', 'photos', 'notes', 'events', 'files', 'contacts'].includes(activeTab) && (
              <button className="btn btn-primary fw-bold px-4 py-2 shadow-lg d-flex align-items-center gap-2" onClick={() => setShowAddForm(true)}>
                <Plus size={18} /> Insert {activeTab.slice(0, -1)}
              </button>
            )
          ) : (
            <div className="p-4 rounded-4 shadow-lg border border-primary animate-in" style={{ background: 'rgba(0,0,0,0.3)' }}>
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h5 className="fw-bold mb-0">{editingAdmin || editingRecord ? `Update Entry: ${activeTab}` : `Record Insertion: ${activeTab}`}</h5>
                <button className="btn btn-sm btn-outline-light" onClick={resetForm}><X size={16} /></button>
              </div>
              <form onSubmit={activeTab === 'admins' ? handleAddAdmin : handleAddRecord} className="row g-3">
                {activeTab === 'admins' ? (
                  <>
                    <div className="col-md-5"><input className="form-control bg-dark text-white border-secondary" placeholder={editingAdmin ? "New Admin ID" : "Admin ID"} value={newAdmin.adminId} onChange={e => setNewAdmin({ ...newAdmin, adminId: e.target.value })} required /></div>
                    <div className="col-md-5"><input className="form-control bg-dark text-white border-secondary" type="password" placeholder={editingAdmin ? "New Passphrase (leave empty to keep current)" : "Passphrase"} value={newAdmin.password} onChange={e => setNewAdmin({ ...newAdmin, password: e.target.value })} required={!editingAdmin} /></div>
                  </>
                ) : (
                  <>
                    {activeTab !== 'users' && (
                      <div className="col-md-4">
                        <select className="form-select bg-dark text-white border-secondary" value={newRecord.userId} onChange={e => setNewRecord({ ...newRecord, userId: e.target.value })} required>
                          <option value="">Choose User Profile...</option>
                          {data.users.map(u => <option key={u._id} value={u._id}>{u.fullname}</option>)}
                        </select>
                      </div>
                    )}
                    {activeTab === 'users' && (
                      <>
                        <div className="col-md-3"><input className="form-control bg-dark text-white border-secondary" placeholder="Full Name" value={newRecord.fullname} onChange={e => setNewRecord({ ...newRecord, fullname: e.target.value })} required={!editingRecord} /></div>
                        <div className="col-md-3"><input className="form-control bg-dark text-white border-secondary" placeholder="Email" value={newRecord.email} onChange={e => setNewRecord({ ...newRecord, email: e.target.value })} required={!editingRecord} /></div>
                        <div className="col-md-2"><input className="form-control bg-dark text-white border-secondary" placeholder="Phone" value={newRecord.phoneNumber} onChange={e => setNewRecord({ ...newRecord, phoneNumber: e.target.value })} required={!editingRecord} /></div>
                        <div className="col-md-2"><input className="form-control bg-dark text-white border-secondary" type="password" placeholder={editingRecord ? "New Pass (Optional)" : "Password"} value={newRecord.password} onChange={e => setNewRecord({ ...newRecord, password: e.target.value })} required={!editingRecord} /></div>
                        <div className="col-md-2"><input className="form-control bg-dark text-white border-secondary" placeholder="Theme (CSS/Gradient)" value={newRecord.theme} onChange={e => setNewRecord({ ...newRecord, theme: e.target.value })} /></div>
                      </>
                    )}
                    {activeTab === 'mails' && (
                      <>
                        <div className="col-md-4"><input className="form-control bg-dark text-white border-secondary" placeholder="Recipient" value={newRecord.recipient} onChange={e => setNewRecord({ ...newRecord, recipient: e.target.value })} required /></div>
                        <div className="col-md-6"><input className="form-control bg-dark text-white border-secondary" placeholder="Subject" value={newRecord.subject} onChange={e => setNewRecord({ ...newRecord, subject: e.target.value })} required /></div>
                        <div className="col-12"><textarea className="form-control bg-dark text-white border-secondary" placeholder="Message Body" value={newRecord.body} onChange={e => setNewRecord({ ...newRecord, body: e.target.value })} required /></div>
                      </>
                    )}
                    {activeTab === 'notes' && (
                      <>
                        <div className="col-md-6"><input className="form-control bg-dark text-white border-secondary" placeholder="Title" value={newRecord.title} onChange={e => setNewRecord({ ...newRecord, title: e.target.value })} required /></div>
                        <div className="col-12"><textarea className="form-control bg-dark text-white border-secondary" placeholder="Description/Content" value={newRecord.content} onChange={e => setNewRecord({ ...newRecord, content: e.target.value })} required /></div>
                      </>
                    )}
                    {activeTab === 'photos' && (
                      <>
                        <div className="col-md-5"><input className="form-control bg-dark text-white border-secondary" placeholder="Photo URL" value={newRecord.url} onChange={e => setNewRecord({ ...newRecord, url: e.target.value })} required /></div>
                        <div className="col-md-3"><input className="form-control bg-dark text-white border-secondary" placeholder="Caption" value={newRecord.caption} onChange={e => setNewRecord({ ...newRecord, caption: e.target.value })} /></div>
                      </>
                    )}
                    {activeTab === 'events' && (
                      <>
                        <div className="col-md-3"><input className="form-control bg-dark text-white border-secondary" placeholder="Event Title" value={newRecord.title} onChange={e => setNewRecord({ ...newRecord, title: e.target.value })} required /></div>
                        <div className="col-md-3"><input className="form-control bg-dark text-white border-secondary" type="date" value={newRecord.date} onChange={e => setNewRecord({ ...newRecord, date: e.target.value })} required /></div>
                        <div className="col-md-2"><input className="form-control bg-dark text-white border-secondary" placeholder="Location" value={newRecord.location} onChange={e => setNewRecord({ ...newRecord, location: e.target.value })} /></div>
                      </>
                    )}
                    {activeTab === 'files' && (
                      <>
                        <div className="col-md-3"><input className="form-control bg-dark text-white border-secondary" placeholder="File Name" value={newRecord.name} onChange={e => setNewRecord({ ...newRecord, name: e.target.value })} required /></div>
                        <div className="col-md-3"><select className="form-select bg-dark text-white border-secondary" value={newRecord.type} onChange={e => setNewRecord({ ...newRecord, type: e.target.value })} required>
                          <option value="">Type Select</option><option value="pdf">PDF Doc</option><option value="doc">Word Doc</option><option value="img">Image</option><option value="zip">Archive</option>
                        </select></div>
                      </>
                    )}
                    {activeTab === 'contacts' && (
                      <>
                        <div className="col-md-3"><input className="form-control bg-dark text-white border-secondary" placeholder="Contact Name" value={newRecord.name} onChange={e => setNewRecord({ ...newRecord, name: e.target.value })} required /></div>
                        <div className="col-md-3"><input className="form-control bg-dark text-white border-secondary" placeholder="Email" value={newRecord.email} onChange={e => setNewRecord({ ...newRecord, email: e.target.value })} /></div>
                        <div className="col-md-2"><input className="form-control bg-dark text-white border-secondary" placeholder="Phone" value={newRecord.phone} onChange={e => setNewRecord({ ...newRecord, phone: e.target.value })} required /></div>
                      </>
                    )}
                  </>
                )}
                <div className="col-md-2">
                  <button className="btn btn-info w-100 fw-bold d-flex align-items-center justify-content-center gap-2 text-white shadow" type="submit">
                    <Save size={18} /> Commit
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        <div className="rounded-4 shadow-lg border border-secondary p-0 overflow-hidden" style={{ background: 'rgba(0,0,0,0.2)' }}>
          <table className="table table-dark table-hover mb-0 align-middle bg-transparent">
            <thead className="border-bottom border-secondary text-uppercase small ls-wide text-white">
              <tr>
                {activeTab === 'admins' && <><th>Admin ID</th><th>Joined</th><th>Status</th><th className="text-end pe-4">Actions</th></>}
                {activeTab === 'users' && <><th>Profile</th><th>Name</th><th>Email</th><th>Theme</th><th>Created</th><th className="text-end pe-4">Actions</th></>}
                {activeTab === 'mails' && <><th>Sender</th><th>Recipient</th><th>Subject</th><th>Preview</th><th className="text-end pe-4">Actions</th></>}
                {activeTab === 'photos' && <><th>Owner</th><th>Preview</th><th>Caption</th><th className="text-end pe-4">Actions</th></>}
                {activeTab === 'notes' && <><th>Owner</th><th>Title</th><th className="text-truncate" style={{ maxWidth: '300px' }}>Content</th><th className="text-end pe-4">Actions</th></>}
                {activeTab === 'events' && <><th>Owner</th><th>Title</th><th>Date</th><th>Location</th><th className="text-end pe-4">Actions</th></>}
                {activeTab === 'files' && <><th>Owner</th><th>Name</th><th>Size</th><th>Type</th><th className="text-end pe-4">Actions</th></>}
                {activeTab === 'contacts' && <><th>Owner</th><th>Contact Name</th><th>Email</th><th>Phone</th><th className="text-end pe-4">Actions</th></>}
              </tr>
            </thead>
            <tbody>
              {data[activeTab]?.map((item) => (
                <tr key={item._id}>
                  {activeTab === 'admins' && (
                    <>
                      <td className="fw-bold text-white">{item.adminId}</td>
                      <td className="text-white small">{new Date(item.createdAt).toLocaleString()}</td>
                      <td><span className="badge bg-dark shadow-sm">Active</span></td>
                      <td className="text-end pe-3">
                        <button className="btn btn-sm btn-outline-dark border-0 me-2" onClick={() => { setEditingAdmin(item); setNewAdmin({ adminId: item.adminId, password: '' }); setShowAddForm(true); }}><Edit size={16} /></button>
                        <button className="btn btn-sm btn-outline-dark border-0" onClick={() => handleDeleteRecord('admins', item._id)}><Trash2 size={16} /></button>
                      </td>
                    </>
                  )}
                  {activeTab === 'users' && (
                    <>
                      <td>
                        {item.profilePhoto ? (
                          <img src={item.profilePhoto} alt="Profile" className="rounded-circle border" style={{ width: '32px', height: '32px', objectFit: 'cover' }} />
                        ) : (
                          <div className="rounded-circle bg-dark d-flex align-items-center justify-content-center text-white" style={{ width: '32px', height: '32px' }}>
                            <Users size={16} />
                          </div>
                        )}
                      </td>
                      <td className="fw-bold text-white">{item.fullname}</td>
                      <td>{item.email}</td>
                      <td>
                        <div className="rounded-2 border" style={{ width: '60px', height: '20px', background: item.theme || 'linear-gradient(135deg, #1d976c 0%, #93f9b9 100%)' }} title={item.theme}></div>
                      </td>
                      <td className="text-white small">{new Date(item.createdAt).toLocaleDateString()}</td>
                      <td className="text-end pe-3">
                        <button className="btn btn-sm btn-outline-dark border-0 me-2" onClick={() => { setEditingRecord(item); setNewRecord({ ...item, userId: item.userId?._id || item.userId }); setShowAddForm(true); }}><Edit size={16} /></button>
                        <button className="btn btn-sm btn-outline-dark border-0" onClick={() => handleDeleteRecord(activeTab, item._id)}><Trash2 size={16} /></button>
                      </td>
                    </>
                  )}
                  {activeTab === 'mails' && (
                    <>
                      <td className="fw-semibold text-white">{item.senderId?.fullname || 'Unknown'}</td>
                      <td className="text-white">{item.recipient}</td>
                      <td className="fw-medium text-white">{item.subject}</td>
                      <td className="text-white small text-truncate" style={{ maxWidth: '200px' }}>{item.body}</td>
                      <td className="text-end pe-3">
                        <button className="btn btn-sm btn-outline-dark border-0 me-2" onClick={() => { setEditingRecord(item); setNewRecord({ ...item, userId: item.senderId?._id || item.senderId }); setShowAddForm(true); }}><Edit size={16} /></button>
                        <button className="btn btn-sm btn-outline-dark border-0" onClick={() => handleDeleteRecord(activeTab, item._id)}><Trash2 size={16} /></button>
                      </td>
                    </>
                  )}
                  {activeTab === 'photos' && (
                    <>
                      <td className="fw-bold text-white">{item.userId?.fullname || 'Deleted'}</td>
                      <td><img src={item.url} width="40" height="40" className="rounded shadow-sm border" alt="preview" /></td>
                      <td className="text-white small">{item.caption}</td>
                      <td className="text-end pe-3">
                        <button className="btn btn-sm btn-outline-dark border-0 me-2" onClick={() => { setEditingRecord(item); setNewRecord({ ...item, userId: item.userId?._id || item.userId }); setShowAddForm(true); }}><Edit size={16} /></button>
                        <button className="btn btn-sm btn-outline-dark border-0" onClick={() => handleDeleteRecord(activeTab, item._id)}><Trash2 size={16} /></button>
                      </td>
                    </>
                  )}
                  {activeTab === 'notes' && (
                    <>
                      <td className="fw-bold text-white">{item.userId?.fullname || 'Deleted'}</td>
                      <td className="fw-bold text-white">{item.title}</td>
                      <td className="text-white" style={{ maxWidth: '300px', whiteSpace: 'pre-wrap' }}>{item.content}</td>
                      <td className="text-end pe-3">
                        <button className="btn btn-sm btn-outline-dark border-0 me-2" onClick={() => { setEditingRecord(item); setNewRecord({ ...item, userId: item.userId?._id || item.userId }); setShowAddForm(true); }}><Edit size={16} /></button>
                        <button className="btn btn-sm btn-outline-dark border-0" onClick={() => handleDeleteRecord(activeTab, item._id)}><Trash2 size={16} /></button>
                      </td>
                    </>
                  )}
                  {activeTab === 'events' && (
                    <>
                      <td className="fw-bold text-white">{item.userId?.fullname || 'Deleted'}</td>
                      <td className="fw-bold text-white">{item.title}</td>
                      <td><span className="badge bg-dark px-3 py-2 shadow-sm fw-light">{new Date(item.date).toLocaleDateString()}</span></td>
                      <td className="text-white small">{item.location || 'N/A'}</td>
                      <td className="text-end pe-3">
                        <button className="btn btn-sm btn-outline-dark border-0 me-2" onClick={() => { setEditingRecord(item); setNewRecord({ ...item, userId: item.userId?._id || item.userId }); setShowAddForm(true); }}><Edit size={16} /></button>
                        <button className="btn btn-sm btn-outline-dark border-0" onClick={() => handleDeleteRecord(activeTab, item._id)}><Trash2 size={16} /></button>
                      </td>
                    </>
                  )}
                  {activeTab === 'files' && (
                    <>
                      <td className="fw-bold text-white">{item.userId?.fullname || 'Deleted'}</td>
                      <td className="fw-bold text-white">{item.name}</td>
                      <td className="text-white small">{item.size || '0 KB'}</td>
                      <td><span className="badge bg-dark shadow-sm">{item.type}</span></td>
                      <td className="text-end pe-3">
                        <button className="btn btn-sm btn-outline-dark border-0 me-2" onClick={() => { setEditingRecord(item); setNewRecord({ ...item, userId: item.userId?._id || item.userId }); setShowAddForm(true); }}><Edit size={16} /></button>
                        <button className="btn btn-sm btn-outline-dark border-0" onClick={() => handleDeleteRecord(activeTab, item._id)}><Trash2 size={16} /></button>
                      </td>
                    </>
                  )}
                  {activeTab === 'contacts' && (
                    <>
                      <td className="fw-bold text-white">{item.userId?.fullname || 'Deleted'}</td>
                      <td className="fw-bold text-white">{item.name}</td>
                      <td>{item.email || 'N/A'}</td>
                      <td>{item.phone}</td>
                      <td className="text-end pe-3">
                        <button className="btn btn-sm btn-outline-dark border-0 me-2" onClick={() => { setEditingRecord(item); setNewRecord({ ...item, userId: item.userId?._id || item.userId }); setShowAddForm(true); }}><Edit size={16} /></button>
                        <button className="btn btn-sm btn-outline-dark border-0" onClick={() => handleDeleteRecord(activeTab, item._id)}><Trash2 size={16} /></button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {Object.keys(data).length > 0 && (!data[activeTab] || data[activeTab].length === 0) && (
            <div className="text-center py-5 text-white animate-pulse">
              <Search size={48} className="mb-3 opacity-25" />
              <div className="h5">Collection Empty</div>
              <p className="small">No records currently stored for this category.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
