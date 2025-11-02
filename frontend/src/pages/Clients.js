import { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Plus, Edit, Trash2, Mail, Phone, Building } from 'lucide-react';

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    address: '',
    notes: '',
  });

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const response = await axios.get('/clients');
      setClients(response.data);
    } catch (error) {
      toast.error('Failed to fetch clients');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingClient) {
        await axios.put(`/clients/${editingClient.id}`, formData);
        toast.success('Client updated successfully');
      } else {
        await axios.post('/clients', formData);
        toast.success('Client created successfully');
      }
      setIsCreateOpen(false);
      setEditingClient(null);
      fetchClients();
      resetForm();
    } catch (error) {
      toast.error(`Failed to ${editingClient ? 'update' : 'create'} client`);
    }
  };

  const handleEdit = (client) => {
    setEditingClient(client);
    setFormData({
      name: client.name,
      email: client.email || '',
      phone: client.phone || '',
      company: client.company || '',
      address: client.address || '',
      notes: client.notes || '',
    });
    setIsCreateOpen(true);
  };

  const handleDelete = async (clientId) => {
    if (!window.confirm('Are you sure you want to delete this client?')) return;
    
    try {
      await axios.delete(`/clients/${clientId}`);
      toast.success('Client deleted successfully');
      fetchClients();
    } catch (error) {
      toast.error('Failed to delete client');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      company: '',
      address: '',
      notes: '',
    });
  };

  const handleDialogClose = (open) => {
    setIsCreateOpen(open);
    if (!open) {
      setEditingClient(null);
      resetForm();
    }
  };

  if (loading) {
    return <div className="text-white text-center py-20">Loading clients...</div>;
  }

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="clients-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Clients</h1>
          <p className="text-gray-400">Manage your client database</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button data-testid="create-client-button" className="rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white neon-button">
              <Plus className="w-4 h-4 mr-2" />
              New Client
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#1a1438] border-white/20 text-white max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl">{editingClient ? 'Edit Client' : 'Create New Client'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Client name"
                    required
                    data-testid="client-name-input"
                    className="bg-white/10 border-white/20 text-white rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@example.com"
                    data-testid="client-email-input"
                    className="bg-white/10 border-white/20 text-white rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1-555-0000"
                    data-testid="client-phone-input"
                    className="bg-white/10 border-white/20 text-white rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Company</Label>
                  <Input
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    placeholder="Company name"
                    data-testid="client-company-input"
                    className="bg-white/10 border-white/20 text-white rounded-xl"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Input
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Full address"
                  data-testid="client-address-input"
                  className="bg-white/10 border-white/20 text-white rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Additional notes..."
                  data-testid="client-notes-input"
                  className="bg-white/10 border-white/20 text-white rounded-xl"
                  rows={3}
                />
              </div>
              <Button type="submit" data-testid="client-submit-button" className="w-full rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
                {editingClient ? 'Update Client' : 'Create Client'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Clients Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="clients-grid">
        {clients.map((client) => (
          <div key={client.id} className="glass-card rounded-2xl p-6 hover:scale-105 transition-transform" data-testid={`client-card-${client.id}`}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                  <Building className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-lg">{client.name}</h3>
                  {client.company && <p className="text-sm text-gray-400">{client.company}</p>}
                </div>
              </div>
            </div>

            <div className="space-y-2 mb-4">
              {client.email && (
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Mail className="w-4 h-4" />
                  <span className="truncate">{client.email}</span>
                </div>
              )}
              {client.phone && (
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Phone className="w-4 h-4" />
                  <span>{client.phone}</span>
                </div>
              )}
            </div>

            {client.notes && (
              <p className="text-sm text-gray-300 mb-4 line-clamp-2">{client.notes}</p>
            )}

            <div className="flex gap-2 pt-4 border-t border-white/10">
              <Button
                onClick={() => handleEdit(client)}
                variant="outline"
                size="sm"
                data-testid={`edit-client-${client.id}`}
                className="flex-1 rounded-xl border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
              >
                <Edit className="w-4 h-4 mr-1" />
                Edit
              </Button>
              <Button
                onClick={() => handleDelete(client.id)}
                variant="outline"
                size="sm"
                data-testid={`delete-client-${client.id}`}
                className="flex-1 rounded-xl border-red-500/50 text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>

      {clients.length === 0 && (
        <div className="text-center py-20">
          <p className="text-gray-400 text-lg">No clients yet. Create your first client to get started!</p>
        </div>
      )}
    </div>
  );
}
