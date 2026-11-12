import React from 'react';
import { NavLink } from 'react-router-dom';
import logoImg from '../../assets/cat-governance-logo.png';
import {
  LayoutDashboard,
  Users,
  FileText,
  HelpCircle,
  Calendar,
  UserCheck,
  Award,
  ShieldAlert,
  Settings,
  BookOpen,
  GraduationCap,
  FileSpreadsheet,
  FileCode2,
} from 'lucide-react';

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MenuItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  badge?: string;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ isOpen, onClose }) => {
  const menuGroups: MenuGroup[] = [
    {
      title: 'UTAMA',
      items: [
        {
          label: 'Dashboard',
          path: '/admin/dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'PELAKSANAAN UJIAN',
      items: [
        {
          label: 'Bank Soal',
          path: '/admin/questions',
          icon: <HelpCircle className="w-4 h-4" />,
        },
        {
          label: 'Paket Ujian',
          path: '/admin/exams',
          icon: <FileText className="w-4 h-4" />,
        },
        {
          label: 'Pusat Kontrol Ujian',
          path: '/admin/schedules',
          icon: <Calendar className="w-4 h-4" />,
          badge: 'Live',
        },
        {
          label: 'Evaluasi & Nilai',
          path: '/admin/results',
          icon: <Award className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'LAYANAN & LABORATORIUM',
      items: [
        {
          label: 'Repositori Skripsi',
          path: '/admin/theses',
          icon: <GraduationCap className="w-4 h-4" />,
          badge: 'S1',
        },
        {
          label: 'Praktek SPSS',
          path: '/admin/spss',
          icon: <FileSpreadsheet className="w-4 h-4" />,
          badge: 'LAB',
        },
        {
          label: 'Praktek NVivo',
          path: '/admin/nvivo',
          icon: <BookOpen className="w-4 h-4" />,
          badge: 'LAB',
        },
        {
          label: 'Policy Brief',
          path: '/admin/policy-brief',
          icon: <FileText className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'TATA KELOLA & SISTEM',
      items: [
        {
          label: 'Log Jejak Audit',
          path: '/admin/activity-log',
          icon: <ShieldAlert className="w-4 h-4" />,
        },
        {
          label: 'Kelola Pengguna',
          path: '/admin/users',
          icon: <Users className="w-4 h-4" />,
        },
        {
          label: 'Pengaturan Server',
          path: '/admin/settings',
          icon: <Settings className="w-4 h-4" />,
        },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-64 bg-[#2b183d] text-white flex flex-col transition-transform duration-300 ease-in-out shadow-2xl border-r border-[#43265f] ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-[80px] px-6 flex items-center justify-between border-b border-[#43265f] bg-[#241334]/80">
          <div className="flex items-center gap-3">
            <img
              src={logoImg}
              alt="LOGIC: Leadership, Governance, Innovation, & Connectifity"
              className="h-9 w-auto brightness-0 invert"
            />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-[#583682] text-white px-2 py-0.5 rounded-full">
            Admin
          </span>
        </div>

        {/* Grouped Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6 no-scrollbar">
          {menuGroups.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <div className="px-3 text-[10px] font-extrabold tracking-widest text-[#ad95cb] uppercase">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => {
                      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                        onClose();
                      }
                    }}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium tracking-wide transition group ${
                        isActive
                          ? 'bg-[#583682] text-white font-bold shadow-xs'
                          : 'text-[#cfc3dc] hover:bg-[#3d2456] hover:text-white'
                      }`
                    }
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="shrink-0 text-[#d9c9ec] group-hover:text-white transition-colors">
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </div>

                    {item.badge && (
                      <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-[#4a2a6b] text-[#e3d7f4] uppercase tracking-wider border border-[#5d3686]">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Sidebar Footer Info */}
        <div className="p-3.5 border-t border-[#43265f] bg-[#241334]/60 text-center space-y-0.5">
          <div className="text-[11px] font-semibold text-[#cfc3dc]">FIA Universitas Madura</div>
          <div className="text-[10px] text-[#8e7a9e] font-mono">LOGIC v2.4</div>
        </div>
      </aside>
    </>
  );
};
