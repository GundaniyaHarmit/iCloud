import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { 
  Users, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X, 
  Save, 
  Phone, 
  Mail, 
  User,
  ArrowLeft,
  MoreVertical,
  MessageSquare
} from 'lucide-react';

const Contacts = ({ user, onBack, onChat, onCall }) => {
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '' });
  const scrollRef = useRef(null);

  const API_URL = 'http://localhost:5000/api/contacts';

  const fetchContacts = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/${user.id}`);
      setContacts(res.data);
    } catch (err) {
      console.error("Failed to fetch contacts", err);
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [contacts]);

  const handleOpenModal = (contact = null) => {
    if (contact) {
      setEditingContact(contact);
      setFormData({ name: contact.name, email: contact.email, phone: contact.phone });
    } else {
      setEditingContact(null);
      setFormData({ name: '', email: '', phone: '' });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingContact) {
        await axios.put(`${API_URL}/update/${editingContact._id}`, formData);
      } else {
        await axios.post(`${API_URL}/add`, { ...formData, userId: user.id });
      }
      setShowModal(false);
      fetchContacts();
    } catch (err) {
      alert("Error saving contact");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this contact?")) {
      try {
        await axios.delete(`${API_URL}/delete/${id}`);
        fetchContacts();
      } catch (err) {
        alert("Error deleting contact");
      }
    }
  };

  const filteredContacts = contacts.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.phone.includes(search) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container mt-4 animate-in">
      <div className="glass-card shadow-lg p-4 min-vh-75 d-flex flex-column" style={{ borderRadius: '24px', background: 'rgba(255, 255, 255, 0.8)', backdropFilter: 'blur(20px)' }}>
        
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div className="d-flex align-items-center gap-3">
            <button className="btn btn-link text-dark p-0" onClick={onBack}>
              <ArrowLeft size={24} />
            </button>
            <h2 className="fw-bold mb-0 d-flex align-items-center gap-2">
              <Users className="text-primary" /> Contacts
            </h2>
          </div>
          <button 
            className="btn btn-primary rounded-pill px-4 d-flex align-items-center gap-2 shadow"
            onClick={() => handleOpenModal()}
          >
            <Plus size={18} /> Add Contact
          </button>
        </div>

        {/* Search Bar */}
        <div className="input-group mb-4 shadow-sm rounded-3 overflow-hidden border">
          <span className="input-group-text bg-white border-0 ps-3">
            <Search size={18} className="text-muted" />
          </span>
          <input 
            type="text" 
            className="form-control border-0 py-2" 
            placeholder="Search name, email or number..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Contacts List */}
        <div ref={scrollRef} className="flex-grow-1 overflow-auto pe-2" style={{ maxHeight: '60vh' }}>
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status"></div>
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <User size={48} className="mb-3 opacity-25" />
              <p>No contacts found.</p>
            </div>
          ) : (
            <div className="row g-3">
              {filteredContacts.map(contact => (
                <div key={contact._id} className="col-md-6 col-lg-4">
                  <div className="card border-0 shadow-sm h-100 hover-scale" style={{ borderRadius: '16px', background: 'rgba(255, 255, 255, 0.5)' }}>
                    <div className="card-body p-3">
                      <div className="d-flex justify-content-between align-items-start">
                        <div className="d-flex align-items-center gap-3">
                          <div className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center fw-bold shadow-sm" style={{ width: '48px', height: '48px', fontSize: '1.2rem' }}>
                            {contact.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h6 className="mb-0 fw-bold">{contact.name}</h6>
                            <small className="text-muted d-block">{contact.phone}</small>
                          </div>
                        </div>
                        <div className="dropdown">
                          <button className="btn btn-link text-muted p-0" data-bs-toggle="dropdown">
                            <MoreVertical size={18} />
                          </button>
                          <ul className="dropdown-menu dropdown-menu-end shadow border-0 rounded-3">
                            <li><button className="dropdown-item d-flex align-items-center gap-2" onClick={() => handleOpenModal(contact)}><Edit2 size={14}/> Edit</button></li>
                            <li><hr className="dropdown-divider"/></li>
                            <li><button className="dropdown-item text-danger d-flex align-items-center gap-2" onClick={() => handleDelete(contact._id)}><Trash2 size={14}/> Delete</button></li>
                          </ul>
                        </div>
                      </div>
                      <div className="mt-3 pt-2 border-top">
                        {contact.email && (
                          <div className="d-flex align-items-center gap-2 small text-muted mb-1">
                            <Mail size={14} /> {contact.email}
                          </div>
                        )}
                        <div className="d-flex align-items-center gap-2 small text-muted">
                          <Phone size={14} /> {contact.phone}
                        </div>
                      </div>
                        <div className="d-flex gap-2 mt-3">
                          <button 
                            className="btn btn-primary flex-grow-1 rounded-pill btn-sm d-flex align-items-center justify-content-center gap-2"
                            onClick={() => onChat({ 
                              _id: contact._id, 
                              fullname: contact.name, 
                              phoneNumber: contact.phone,
                              email: contact.email 
                            })}
                          >
                            <MessageSquare size={14} /> Message
                          </button>
                          <button 
                            className="btn btn-outline-success rounded-circle p-2 d-flex align-items-center justify-content-center shadow-sm"
                            title="Voice Call"
                            onClick={() => onCall({
                                _id: contact._id,
                                fullname: contact.name,
                                phoneNumber: contact.phone
                            })}
                          >
                            <Phone size={14} />
                          </button>
                        </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal / Overlay for Add/Edit */}
        {showModal && (
          <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" style={{ background: 'rgba(0,0,0,0.4)', zIndex: 1050, backdropFilter: 'blur(5px)' }}>
            <div className="glass-card p-4 shadow-2xl animate-in" style={{ width: '100%', maxWidth: '400px', borderRadius: '24px' }}>
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="fw-bold mb-0">{editingContact ? 'Edit Contact' : 'New Contact'}</h4>
                <button className="btn btn-link text-muted p-0" onClick={() => setShowModal(false)}><X size={24}/></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label small fw-medium">Full Name</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-0"><User size={18}/></span>
                    <input 
                      type="text" 
                      className="form-control bg-light border-0" 
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      required
                      placeholder="Enter name"
                    />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-medium">Email Address</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-0"><Mail size={18}/></span>
                    <input 
                      type="email" 
                      className="form-control bg-light border-0" 
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      placeholder="Optional"
                    />
                  </div>
                </div>
                <div className="mb-4">
                  <label className="form-label small fw-medium">Phone Number</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-0"><Phone size={18}/></span>
                    <input 
                      type="text" 
                      className="form-control bg-light border-0" 
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      required
                      placeholder="+1 234 567 890"
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary w-100 py-2 fw-bold shadow d-flex align-items-center justify-content-center gap-2">
                  <Save size={18} /> {editingContact ? 'Update Contact' : 'Save Contact'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Contacts;
