import { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Users, DollarSign, Briefcase } from 'lucide-react';

const COLORS = ['#7877c6', '#ff67a3', '#4ade80', '#fbbf24', '#f87171'];

export default function Dashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('/analytics');
      setAnalytics(response.data);
    } catch (error) {
      toast.error('Failed to fetch analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-white text-center py-20">Loading analytics...</div>;
  }

  if (!analytics) {
    return <div className="text-white text-center py-20">No data available</div>;
  }

  const funnelData = [
    { name: 'Prospect', value: analytics.conversion_funnel.Prospect || 0 },
    { name: 'Negotiation', value: analytics.conversion_funnel.Negotiation || 0 },
    { name: 'Closed', value: analytics.conversion_funnel.Closed || 0 },
  ];

  const stats = [
    {
      title: 'Total Leads',
      value: analytics.total_leads,
      icon: Briefcase,
      color: 'from-purple-500 to-purple-600',
      testId: 'stat-total-leads'
    },
    {
      title: 'Total Value',
      value: `$${analytics.total_value.toLocaleString()}`,
      icon: DollarSign,
      color: 'from-pink-500 to-pink-600',
      testId: 'stat-total-value'
    },
    {
      title: 'In Negotiation',
      value: analytics.conversion_funnel.Negotiation || 0,
      icon: TrendingUp,
      color: 'from-blue-500 to-blue-600',
      testId: 'stat-negotiation'
    },
    {
      title: 'Closed Deals',
      value: analytics.conversion_funnel.Closed || 0,
      icon: Users,
      color: 'from-green-500 to-green-600',
      testId: 'stat-closed'
    },
  ];

  return (
    <div className="space-y-8 animate-fadeIn" data-testid="dashboard-page">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-gray-400">Welcome to your CRM analytics overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              data-testid={stat.testId}
              className="glass-card rounded-2xl p-6 hover:scale-105 transition-transform duration-300"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-gray-400 text-sm mb-1">{stat.title}</p>
              <p className="text-3xl font-bold text-white">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Leads */}
        <div className="glass-card rounded-2xl p-6" data-testid="monthly-leads-chart">
          <h3 className="text-xl font-semibold text-white mb-6">Monthly Leads</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analytics.monthly_leads}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="month" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(26, 20, 56, 0.95)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                }}
              />
              <Bar dataKey="count" fill="url(#colorGradient)" radius={[8, 8, 0, 0]} />
              <defs>
                <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7877c6" />
                  <stop offset="100%" stopColor="#ff67a3" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Conversion Funnel */}
        <div className="glass-card rounded-2xl p-6" data-testid="conversion-funnel-chart">
          <h3 className="text-xl font-semibold text-white mb-6">Conversion Funnel</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={funnelData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {funnelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(26, 20, 56, 0.95)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Lead Velocity */}
        <div className="glass-card rounded-2xl p-6" data-testid="lead-velocity-chart">
          <h3 className="text-xl font-semibold text-white mb-6">Lead Velocity (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analytics.lead_velocity}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="date" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(26, 20, 56, 0.95)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                }}
              />
              <Line type="monotone" dataKey="count" stroke="#ff67a3" strokeWidth={3} dot={{ fill: '#ff67a3', r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Top Sources */}
        <div className="glass-card rounded-2xl p-6" data-testid="top-sources-chart">
          <h3 className="text-xl font-semibold text-white mb-6">Top Lead Sources</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analytics.top_sources} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis type="number" stroke="#9ca3af" />
              <YAxis dataKey="source" type="category" stroke="#9ca3af" width={100} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(26, 20, 56, 0.95)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                }}
              />
              <Bar dataKey="count" fill="#7877c6" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
