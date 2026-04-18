import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Calendar as CalendarIcon, Plus, ArrowLeft, MapPin, Clock, Trash2, Edit } from 'lucide-react';
import axios from 'axios';

const Calendar = ({ user, onBack }) => {
  const [events, setEvents] = useState([]);
  const [formData, setFormData] = useState({ title: '', date: '', location: '' });
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [alert, setAlert] = useState(null); // { type: 'success', message: '' }
  const scrollRef = useRef(null);

  const API_URL = 'http://localhost:5000/api/services/events';

  const fetchEvents = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/${user.id}`);
      setEvents(res.data);
    } catch (err) { console.error(err); }
  }, [user.id]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [events]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API_URL}/add`, { userId: user.id, ...formData });
      setFormData({ title: '', date: '', location: '' });
      fetchEvents();
      setAlert({ type: 'success', message: 'Event scheduled successfully!' });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) { 
        setAlert({ type: 'danger', message: 'Error saving event to cloud.' }); 
    }
    finally { setLoading(false); }
  };

  const handleUpdate = (ev) => {
    setFormData({ 
      title: ev.title, 
      date: ev.date.split('T')[0], 
      location: ev.location || '' 
    });
    setEditingId(ev._id);
  };

  const handleSaveUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.put(`${API_URL}/${editingId}`, formData);
      setFormData({ title: '', date: '', location: '' });
      setEditingId(null);
      fetchEvents();
      alert("Event updated!");
    } catch (err) { 
        console.error("Update Event Error:", err);
        alert("Failed to update event: " + (err.response?.data?.message || err.message)); 
    }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Cancel this event?")) return;
    try {
      await axios.delete(`${API_URL}/${id}`);
      setAlert({ type: 'warning', message: 'Event removed from schedule.' });
      setTimeout(() => setAlert(null), 3000);
      fetchEvents();
    } catch (err) { 
        setAlert({ type: 'danger', message: 'Failed to clear event.' });
    }
  };

  return (
    <div className="container py-4 h-100">
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-outline-light rounded-circle" onClick={onBack}><ArrowLeft /></button>
        <h2 className="text-white mb-0 d-flex align-items-center gap-2 font-light"><CalendarIcon /> Calendar</h2>
      </div>

      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible fade show shadow-lg rounded-4 mb-4`} role="alert">
           <div className="fw-bold fs-6">{alert.message}</div>
           <button type="button" className="btn-close" onClick={() => setAlert(null)}></button>
        </div>
      )}

      <div className="row g-4 h-100">
        <div className="col-md-5">
          <div className="glass-card shadow-lg p-4">
            <h5 className="mb-4 text-dark font-semibold"><Plus size={18} /> {editingId ? 'Edit Event' : 'Schedule Event'}</h5>
            <form onSubmit={editingId ? handleSaveUpdate : handleSubmit}>
              <div className="mb-3">
                <input type="text" className="form-control" placeholder="Event Name" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} required />
              </div>
              <div className="mb-3">
                <input type="date" className="form-control" value={formData.date} onChange={(e) => setFormData({...formData, date: e.target.value})} required />
              </div>
              <div className="mb-4">
                <input type="text" className="form-control" placeholder="Location" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} />
              </div>
              <button className="btn btn-primary w-100 h-2.5rem" type="submit" disabled={loading}>
                {editingId ? 'Save Changes' : 'Add to Calendar'}
              </button>
              {editingId && <button className="btn btn-link w-100 mt-2 text-muted" onClick={() => { setEditingId(null); setFormData({ title: '', date: '', location: '' }); }}>Cancel</button>}
            </form>
          </div>
        </div>
        <div className="col-md-7">
          <div ref={scrollRef} className="glass-card p-4 h-100 overflow-auto" style={{ maxHeight: '600px' }}>
            <h5 className="mb-4 text-dark font-semibold">Your Schedule</h5>
            <div className="d-flex flex-column gap-3">
                {events.map(ev => (
                 <div key={ev._id} className="p-3 bg-white bg-opacity-70 rounded-3 border-start border-primary border-4 shadow-sm">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <div className="d-flex align-items-center gap-3">
                        <span className="fw-bold text-dark">{ev.title}</span>
                        <div className="d-flex align-items-center gap-2">
                          <button 
                            onClick={() => handleUpdate(ev)}
                            className="btn btn-link text-primary p-0 border-0"
                            title="Edit Event"
                          >
                            <Edit size={14} />
                          </button>
                          <button 
                            onClick={() => handleDelete(ev._id)}
                            className="btn btn-link text-danger p-0 border-0 hover-scale-sm"
                            title="Delete Event"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <span className="text-primary small fw-semibold"><Clock size={14} className="me-1" />{new Date(ev.date).toLocaleDateString()}</span>
                    </div>
                    {ev.location && <div className="text-muted small"><MapPin size={14} className="me-1" />{ev.location}</div>}
                </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Calendar;
