import { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { FileText, User, Calendar } from 'lucide-react';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await axios.get('/audit-logs');
      setLogs(response.data);
    } catch (error) {
      toast.error('Failed to fetch audit logs');
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'CREATE':
        return 'bg-green-500/20 text-green-400';
      case 'UPDATE':
        return 'bg-blue-500/20 text-blue-400';
      case 'DELETE':
        return 'bg-red-500/20 text-red-400';
      case 'EXPORT':
        return 'bg-purple-500/20 text-purple-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  if (loading) {
    return <div className="text-white text-center py-20">Loading audit logs...</div>;
  }

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="audit-logs-page">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-white mb-2">Audit Logs</h1>
        <p className="text-gray-400">Track all system activities and changes</p>
      </div>

      {/* Logs List */}
      <div className="glass-card rounded-2xl p-6">
        {logs.length === 0 ? (
          <div className="text-center py-20">
            <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">No audit logs yet</p>
          </div>
        ) : (
          <div className="space-y-3" data-testid="audit-logs-list">
            {logs.map((log) => (
              <div
                key={log.id}
                className="bg-white/5 rounded-xl p-4 border border-white/10 hover:bg-white/10 transition-colors"
                data-testid={`audit-log-${log.id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                      <span className="text-sm text-gray-400">
                        {log.entity_type.charAt(0).toUpperCase() + log.entity_type.slice(1)}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4" />
                        <span>User ID: {log.user_id.substring(0, 8)}...</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{format(new Date(log.created_at), 'MMM dd, yyyy HH:mm:ss')}</span>
                      </div>
                    </div>
                    {log.details && (
                      <p className="mt-2 text-sm text-white">{log.details}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
