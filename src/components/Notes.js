import React, { useState, useEffect, useCallback, useRef } from 'react';
import { StickyNote, ArrowLeft, Trash2, Edit } from 'lucide-react';
import axios from 'axios';
import Alert from './Alert';

const Notes = ({ user, onBack }) => {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [alert, setAlert] = useState(null); // { type: 'success', message: '' }
  const scrollRef = useRef(null);

  const API_URL = 'http://localhost:5000/api/services/notes';

  const fetchNotes = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/${user.id}`);
      setNotes(res.data);
    } catch (err) { console.error(err); }
  }, [user.id]);

  useEffect(() => { fetchNotes(); }, [fetchNotes]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [notes]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API_URL}/add`, { userId: user.id, title, content });
      setTitle(''); setContent('');
      fetchNotes();
      setAlert({ type: 'success', message: 'Note saved successfully to your cloud!' });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) { 
      setAlert({ type: 'danger', message: err.response?.data?.message || err.message });
      setTimeout(() => setAlert(null), 5000);
    }
    finally { setLoading(false); }
  };

  const handleUpdate = async (id) => {
    const note = notes.find(n => n._id === id);
    setTitle(note.title);
    setContent(note.content);
    setEditingId(id);
  };

  const handleSaveUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
        await axios.put(`${API_URL}/${editingId}`, { title, content });
        setTitle(''); setContent('');
        setEditingId(null);
        fetchNotes();
        setAlert({ type: 'info', message: 'Note updated successfully.' });
        setTimeout(() => setAlert(null), 3000);
    } catch (err) { 
        setAlert({ type: 'danger', message: "Error updating note." });
    }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this note?")) return;
    try {
      await axios.delete(`${API_URL}/${id}`);
      fetchNotes();
      setAlert({ type: 'warning', message: 'Note permanently deleted.' });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) { 
        setAlert({ type: 'danger', message: "Failed to delete note." });
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-outline-light rounded-circle" onClick={onBack}><ArrowLeft /></button>
        <h2 className="text-white mb-0 d-flex align-items-center gap-2"><StickyNote /> Notes</h2>
      </div>

      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <div className="row g-4 h-100">
        <div className="col-md-5">
          <div className="glass-card p-4">
            <h5 className="mb-4 text-dark font-semibold">{editingId ? 'Edit Note' : 'New Note'}</h5>
            <form onSubmit={editingId ? handleSaveUpdate : handleSubmit}>
              <div className="mb-3">
                <input type="text" className="form-control" placeholder="Note Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
              <div className="mb-4">
                <textarea rows="8" className="form-control" placeholder="Type your note content here..." value={content} onChange={(e) => setContent(e.target.value)} required />
              </div>
              <button className="btn btn-primary w-100 py-3" type="submit" disabled={loading}>
                {editingId ? 'Save Changes' : 'Save Note'}
              </button>
              {editingId && <button className="btn btn-link w-100 mt-2 text-muted" onClick={() => { setEditingId(null); setTitle(''); setContent(''); }}>Cancel</button>}
            </form>
          </div>
        </div>
        <div className="col-md-7">
          <div ref={scrollRef} className="glass-card p-4 h-100 overflow-auto" style={{ maxHeight: '600px' }}>
            <h5 className="mb-4 text-dark font-semibold">All Notes</h5>
            {notes.map(n => (
              <div key={n._id} className="p-3 bg-white bg-opacity-70 rounded-3 mb-3 border shadow-sm hover-scale shadow-sm position-relative">
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div className="fw-bold text-primary mb-1 flex-grow-1">{n.title}</div>
                  <div className="d-flex align-items-center gap-2">
                    <button 
                      onClick={() => handleUpdate(n._id)}
                      className="btn btn-link text-primary p-0 border-0"
                      title="Edit Note"
                    >
                      <Edit size={16} />
                    </button>
                    <button 
                      onClick={() => handleDelete(n._id)}
                      className="btn btn-link text-danger p-0 border-0"
                      title="Delete Note"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="text-muted small text-truncate-3">{n.content}</div>
                <div className="text-end text-muted mt-2 small" style={{ fontSize: '0.7rem'}}>{new Date(n.createdAt).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Notes;
