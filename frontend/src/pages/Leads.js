import { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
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
import { Plus, Download, Filter, DollarSign, User, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';

const stages = ['Prospect', 'Negotiation', 'Closed'];

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [filters, setFilters] = useState({ stage: '', source: '', owner: '', status: '' });

  const [newLead, setNewLead] = useState({
    client_id: '',
    title: '',
    value: 0,
    stage: 'Prospect',
    source: '',
    owner: '',
    next_action: '',
    next_action_date: '',
    status: 'Open',
    probability: 25,
  });

  useEffect(() => {
    fetchLeads();
    fetchClients();
  }, [filters]);

  const fetchLeads = async () => {
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      const response = await axios.get(`/leads?${params}`);
      setLeads(response.data);
    } catch (error) {
      toast.error('Failed to fetch leads');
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

  const handleCreateLead = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/leads', newLead);
      toast.success('Lead created successfully');
      setIsCreateOpen(false);
      fetchLeads();
      setNewLead({
        client_id: '',
        title: '',
        value: 0,
        stage: 'Prospect',
        source: '',
        owner: '',
        next_action: '',
        next_action_date: '',
        status: 'Open',
        probability: 25,
      });
    } catch (error) {
      toast.error('Failed to create lead');
    }
  };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;

    if (source.droppableId === destination.droppableId) return;

    const newStage = destination.droppableId;
    const leadId = draggableId;

    try {
      await axios.put(`/leads/${leadId}`, { stage: newStage });
      toast.success(`Lead moved to ${newStage}`);
      fetchLeads();
    } catch (error) {
      toast.error('Failed to update lead');
    }
  };

  const handleExport = async () => {
    try {
      const response = await axios.get('/export?entity=leads', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'leads_export.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Export completed');
    } catch (error) {
      toast.error('Failed to export leads');
    }
  };

  const getLeadsByStage = (stage) => {
    return leads.filter((lead) => lead.stage === stage);
  };

  if (loading) {
    return <div className="text-white text-center py-20">Loading leads...</div>;
  }

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="leads-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Leads Pipeline</h1>
          <p className="text-gray-400">Manage your sales opportunities</p>
        </div>
        <div className="flex gap-3">
          <Button
            onClick={handleExport}
            variant="outline"
            data-testid="export-leads-button"
            className="rounded-xl border-white/20 text-white hover:bg-white/10"
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="create-lead-button" className="rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white neon-button">
                <Plus className="w-4 h-4 mr-2" />
                New Lead
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#1a1438] border-white/20 text-white max-w-2xl">
              <DialogHeader>
                <DialogTitle className="text-2xl">Create New Lead</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateLead} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Client</Label>
                    <Select value={newLead.client_id} onValueChange={(value) => setNewLead({ ...newLead, client_id: value })} required>
                      <SelectTrigger data-testid="lead-client-select" className="bg-white/10 border-white/20 text-white rounded-xl">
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
                    <Label>Title</Label>
                    <Input
                      value={newLead.title}
                      onChange={(e) => setNewLead({ ...newLead, title: e.target.value })}
                      placeholder="Deal title"
                      required
                      data-testid="lead-title-input"
                      className="bg-white/10 border-white/20 text-white rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Value ($)</Label>
                    <Input
                      type="number"
                      value={newLead.value}
                      onChange={(e) => setNewLead({ ...newLead, value: parseFloat(e.target.value) })}
                      placeholder="0"
                      data-testid="lead-value-input"
                      className="bg-white/10 border-white/20 text-white rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Source</Label>
                    <Input
                      value={newLead.source}
                      onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}
                      placeholder="Website, Referral, etc."
                      data-testid="lead-source-input"
                      className="bg-white/10 border-white/20 text-white rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Owner</Label>
                    <Input
                      value={newLead.owner}
                      onChange={(e) => setNewLead({ ...newLead, owner: e.target.value })}
                      placeholder="Sales rep name"
                      data-testid="lead-owner-input"
                      className="bg-white/10 border-white/20 text-white rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Next Action</Label>
                    <Input
                      value={newLead.next_action}
                      onChange={(e) => setNewLead({ ...newLead, next_action: e.target.value })}
                      placeholder="Follow up, demo, etc."
                      data-testid="lead-next-action-input"
                      className="bg-white/10 border-white/20 text-white rounded-xl"
                    />
                  </div>
                </div>
                <Button type="submit" data-testid="lead-submit-button" className="w-full rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
                  Create Lead
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6" data-testid="kanban-board">
          {stages.map((stage) => {
            const stageLeads = getLeadsByStage(stage);
            const stageColor =
              stage === 'Prospect'
                ? 'from-blue-500 to-blue-600'
                : stage === 'Negotiation'
                ? 'from-yellow-500 to-yellow-600'
                : 'from-green-500 to-green-600';

            return (
              <Droppable key={stage} droppableId={stage}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`glass-card rounded-2xl p-4 min-h-[600px] transition-all ${
                      snapshot.isDraggingOver ? 'ring-2 ring-purple-500' : ''
                    }`}
                    data-testid={`stage-${stage.toLowerCase()}`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-white">{stage}</h3>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium bg-gradient-to-r ${stageColor} text-white`}>
                        {stageLeads.length}
                      </span>
                    </div>
                    <div className="space-y-3">
                      {stageLeads.map((lead, index) => (
                        <Draggable key={lead.id} draggableId={lead.id} index={index}>
                          {(provided, snapshot) => (
                            <Link
                              to={`/leads/${lead.id}`}
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              data-testid={`lead-card-${lead.id}`}
                              className={`block bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-all ${
                                snapshot.isDragging ? 'shadow-2xl rotate-2 scale-105' : ''
                              }`}
                            >
                              <h4 className="font-semibold text-white mb-2 line-clamp-2">{lead.title}</h4>
                              <div className="space-y-2 text-sm text-gray-400">
                                <div className="flex items-center gap-2">
                                  <DollarSign className="w-4 h-4" />
                                  <span>${lead.value.toLocaleString()}</span>
                                </div>
                                {lead.owner && (
                                  <div className="flex items-center gap-2">
                                    <User className="w-4 h-4" />
                                    <span>{lead.owner}</span>
                                  </div>
                                )}
                                {lead.next_action && (
                                  <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4" />
                                    <span className="line-clamp-1">{lead.next_action}</span>
                                  </div>
                                )}
                              </div>
                              <div className="mt-3 pt-3 border-t border-white/10">
                                <span
                                  className={`inline-block px-2 py-1 rounded-full text-xs ${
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
                            </Link>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  </div>
                )}
              </Droppable>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
}
