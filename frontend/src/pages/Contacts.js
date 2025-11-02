import { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Edit, Trash2, Mail, Phone, UserCircle, Star } from 'lucide-react';

export default function Contacts() {
  const [contacts, setContacts] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({
    client_id: '',
    name: '',
    email: '',
    phone: '',
    position: '',
    is_primary: false,
  });

  useEffect(() => {
    fetchContacts();
    fetchClients();
  }, []);

  const fetchContacts = async () => {
    try {
      const response = await axios.get('/contacts');
      setContacts(response.data);
    } catch (error) {
      toast.error('Failed to fetch contacts');
    } finally {
      setLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      const response = await axios.get('/clients');
      setClients(response.data);
    } catch (error) {
      console.error('Failed to fetch clients');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingContact) {
        await axios.put(`/contacts/${editingContact.id}`, formData);
        toast.success('Contact updated successfully');
      } else {
        await axios.post('/contacts', formData);
        toast.success('Contact created successfully');
      }
      setIsCreateOpen(false);
      setEditingContact(null);
      fetchContacts();
      resetForm();
    } catch (error) {
      toast.error(`Failed to ${editingContact ? 'update' : 'create'} contact`);
    }
  };

  const handleEdit = (contact) => {
    setEditingContact(contact);
    setFormData({
      client_id: contact.client_id,
      name: contact.name,
      email: contact.email || '',
      phone: contact.phone || '',
      position: contact.position || '',
      is_primary: contact.is_primary,
    });
    setIsCreateOpen(true);
  };

  const handleDelete = async (contactId) => {
    if (!window.confirm('Are you sure you want to delete this contact?')) return;
    
    try {
      await axios.delete(`/contacts/${contactId}`);
      toast.success('Contact deleted successfully');
      fetchContacts();
    } catch (error) {
      toast.error('Failed to delete contact');
    }
  };

  const resetForm = () => {
    setFormData({
      client_id: '',
      name: '',
      email: '',
      phone: '',
      position: '',
      is_primary: false,
    });
  };

  const handleDialogClose = (open) => {
    setIsCreateOpen(open);
    if (!open) {
      setEditingContact(null);
      resetForm();
    }
  };

  const getClientName = (clientId) => {
    const client = clients.find(c => c.id === clientId);
    return client ? client.name : 'Unknown';
  };

  if (loading) {
    return <div className="text-white text-center py-20">Loading contacts...</div>;
  }

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="contacts-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Contacts</h1>
          <p className="text-gray-400">Manage client contact persons</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button data-testid="create-contact-button" className="rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white neon-button">
              <Plus className="w-4 h-4 mr-2" />
              New Contact
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#1a1438] border-white/20 text-white max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl">{editingContact ? 'Edit Contact' : 'Create New Contact'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label>Client *</Label>
                  <Select value={formData.client_id} onValueChange={(value) => setFormData({ ...formData, client_id: value })} required>
                    <SelectTrigger data-testid="contact-client-select" className="bg-white/10 border-white/20 text-white rounded-xl">
                      <SelectValue placeholder="Select client" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1a1438] border-white/20 text-white">
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Contact name"
                    required
                    data-testid="contact-name-input"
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
                    data-testid="contact-email-input"
                    className="bg-white/10 border-white/20 text-white rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1-555-0000"
                    data-testid="contact-phone-input"
                    className="bg-white/10 border-white/20 text-white rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Position</Label>
                  <Input
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    placeholder="CEO, Manager, etc."
                    data-testid="contact-position-input"
                    className="bg-white/10 border-white/20 text-white rounded-xl"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_primary"
                  checked={formData.is_primary}
                  onChange={(e) => setFormData({ ...formData, is_primary: e.target.checked })}
                  data-testid="contact-primary-checkbox"
                  className="w-4 h-4 rounded bg-white/10 border-white/20"
                />
                <Label htmlFor="is_primary" className="cursor-pointer">Primary Contact</Label>
              </div>
              <Button type="submit" data-testid="contact-submit-button" className="w-full rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
                {editingContact ? 'Update Contact' : 'Create Contact'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Contacts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="contacts-grid">
        {contacts.map((contact) => (
          <div key={contact.id} className="glass-card rounded-2xl p-6 hover:scale-105 transition-transform" data-testid={`contact-card-${contact.id}`}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                  <UserCircle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white text-lg">{contact.name}</h3>
                    {contact.is_primary && (
                      <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                    )}
                  </div>
                  {contact.position && <p className="text-sm text-gray-400">{contact.position}</p>}
                </div>
              </div>
            </div>

            <div className="mb-4">
              <p className="text-xs text-gray-500 mb-1">Client</p>
              <p className="text-sm text-purple-400 font-medium">{getClientName(contact.client_id)}</p>
            </div>

            <div className="space-y-2 mb-4">
              {contact.email && (
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Mail className="w-4 h-4" />
                  <span className="truncate">{contact.email}</span>
                </div>
              )}
              {contact.phone && (
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Phone className="w-4 h-4" />
                  <span>{contact.phone}</span>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-4 border-t border-white/10">
              <Button
                onClick={() => handleEdit(contact)}
                variant="outline"
                size="sm"
                data-testid={`edit-contact-${contact.id}`}
                className="flex-1 rounded-xl border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
              >
                <Edit className="w-4 h-4 mr-1" />
                Edit
              </Button>
              <Button
                onClick={() => handleDelete(contact.id)}
                variant="outline"
                size="sm"
                data-testid={`delete-contact-${contact.id}`}
                className="flex-1 rounded-xl border-red-500/50 text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>

      {contacts.length === 0 && (
        <div className="text-center py-20">
          <p className="text-gray-400 text-lg">No contacts yet. Create your first contact to get started!</p>
        </div>
      )}
    </div>
  );
}
