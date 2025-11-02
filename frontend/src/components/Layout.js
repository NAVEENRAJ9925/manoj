import { Outlet, Link, useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import { LayoutDashboard, Users, Briefcase, UserCircle, FileText, LogOut } from 'lucide-react';

export default function Layout({ user, onLogout }) {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/leads', label: 'Leads', icon: Briefcase },
    { path: '/clients', label: 'Clients', icon: Users },
    { path: '/contacts', label: 'Contacts', icon: UserCircle },
    { path: '/audit-logs', label: 'Audit Logs', icon: FileText },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 glass border-r border-white/10 fixed h-full animate-slideIn">
        <div className="p-6">
          <h2 className="text-2xl font-bold gradient-text mb-8">CRM System</h2>
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
              return (
                <Link key={item.path} to={item.path} data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}>
                  <Button
                    variant="ghost"
                    className={`w-full justify-start rounded-xl transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-white'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-4 h-4 mr-3" />
                    {item.label}
                  </Button>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="absolute bottom-0 w-full p-6 border-t border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-semibold text-white">{user.full_name}</p>
              <p className="text-xs text-gray-400">{user.email}</p>
            </div>
          </div>
          <Button
            onClick={onLogout}
            variant="outline"
            data-testid="logout-button"
            className="w-full rounded-xl border-red-500/50 text-red-400 hover:bg-red-500/10 hover:text-red-300"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8 relative z-10">
        <Outlet />
      </main>
    </div>
  );
}
