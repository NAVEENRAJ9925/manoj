import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Plus, Trash2, DollarSign, User, Calendar, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';

export default function LeadDetail() {
  const { leadId } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLead();
    fetchNotes();
  }, [leadId]);

  const fetchLead = async () => {
    try {
      const response = await axios.get(`/leads/${leadId}`);
      setLead(response.data);
    } catch (error) {
      toast.error('Failed to fetch lead');
      navigate('/leads');
    } finally {
      setLoading(false);
    }
  };

  const fetchNotes = async () => {
    try {
      const response = await axios.get(`/notes?lead_id=${leadId}`);
      setNotes(response.data);
    } catch (error) {
      console.error('Failed to fetch notes');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    try {
      const user = await axios.get('/auth/me');
      await axios.post('/notes', {
        lead_id: leadId,
        content: newNote,
        created_by: user.data.id,
      });
      toast.success('Note added');
      setNewNote('');
      fetchNotes();
    } catch (error) {
      toast.error('Failed to add note');
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await axios.delete(`/notes/${noteId}`);
      toast.success('Note deleted');
      fetchNotes();
    } catch (error) {
      toast.error('Failed to delete note');
    }
  };

  if (loading) {
    return <div className="text-white text-center py-20">Loading lead details...</div>;
  }

  if (!lead) {
    return <div className="text-white text-center py-20">Lead not found</div>;
  }

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="lead-detail-page">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          onClick={() => navigate('/leads')}
          variant="ghost"
          data-testid="back-to-leads-button"
          className="rounded-xl text-white hover:bg-white/10"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">{lead.title}</h1>
          <p className="text-gray-400">Lead Details & Activity</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lead Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-5 h-5 text-green-400" />
                <p className="text-sm text-gray-400">Value</p>
              </div>
              <p className="text-2xl font-bold text-white">${lead.value.toLocaleString()}</p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5 text-blue-400" />
                <p className="text-sm text-gray-400">Stage</p>
              </div>
              <p className="text-2xl font-bold text-white">{lead.stage}</p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <User className="w-5 h-5 text-purple-400" />
                <p className="text-sm text-gray-400">Owner</p>
              </div>
              <p className="text-lg font-semibold text-white">{lead.owner || 'Unassigned'}</p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-5 h-5 text-pink-400" />
                <p className="text-sm text-gray-400">Probability</p>
              </div>
              <p className="text-2xl font-bold text-white">{lead.probability}%</p>
            </div>
          </div>

          {/* Lead Details */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Lead Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-400 mb-1">Source</p>
                <p className="text-white font-medium">{lead.source || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-400 mb-1">Status</p>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                    lead.status === 'Won'
                      ? 'bg-green-500/20 text-green-400'
                      : lead.status === 'Lost'
                      ? 'bg-red-500/20 text-red-400'
                      : 'bg-blue-500/20 text-blue-400'
                  }`}
                >
                  {lead.status}
                </span>
              </div>
              <div>
                <p className="text-gray-400 mb-1">Next Action</p>
                <p className="text-white font-medium">{lead.next_action || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-400 mb-1">Next Action Date</p>
                <p className="text-white font-medium">
                  {lead.next_action_date ? format(new Date(lead.next_action_date), 'MMM dd, yyyy') : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-gray-400 mb-1">Created</p>
                <p className="text-white font-medium">{format(new Date(lead.created_at), 'MMM dd, yyyy')}</p>
              </div>
              <div>
                <p className="text-gray-400 mb-1">Last Updated</p>
                <p className="text-white font-medium">{format(new Date(lead.updated_at), 'MMM dd, yyyy')}</p>
              </div>
            </div>
          </div>

          {/* Notes Timeline */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Notes & Activity</h3>
            
            {/* Add Note Form */}
            <form onSubmit={handleAddNote} className="mb-6">
              <div className="flex gap-3">
                <Textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Add a note..."
                  data-testid="note-input"
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 rounded-xl resize-none"
                  rows={2}
                />
                <Button
                  type="submit"
                  data-testid="add-note-button"
                  className="rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </form>

            {/* Notes List */}
            <div className="space-y-4" data-testid="notes-timeline">
              {notes.length === 0 ? (
                <p className="text-center text-gray-400 py-8">No notes yet</p>
              ) : (
                notes.map((note) => (
                  <div key={note.id} className="bg-white/5 rounded-xl p-4 border border-white/10" data-testid={`note-${note.id}`}>
                    <div className="flex justify-between items-start mb-2">
                      <p className="text-sm text-gray-400">{format(new Date(note.created_at), 'MMM dd, yyyy HH:mm')}</p>
                      <Button
                        onClick={() => handleDeleteNote(note.id)}
                        variant="ghost"
                        size="sm"
                        data-testid={`delete-note-${note.id}`}
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="text-white">{note.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Actions */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <Button className="w-full rounded-xl bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/50">
                Mark as Won
              </Button>
              <Button className="w-full rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/50">
                Mark as Lost
              </Button>
              <Button className="w-full rounded-xl bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 border border-blue-500/50">
                Schedule Follow-up
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
