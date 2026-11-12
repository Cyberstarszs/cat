import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { alert } from '../../utils/alert';
import {
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
} from 'lucide-react';

interface AdminHeaderProps {
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
  title: string;
  category?: string;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  onToggleSidebar,
  sidebarOpen,
  title,
  category = 'PANEL ADMIN',
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const confirmed = await alert.confirm({
      title: 'Keluar dari Sesi Administrator?',
      text: 'Pastikan seluruh perubahan data telah tersimpan sebelum mengakhiri sesi administrasi.',
      confirmButtonText: 'Ya, Keluar',
      cancelButtonText: 'Batal',
      icon: 'question',
    });
    if (!confirmed) return;

    await logout();
    navigate('/login');
  };

  const userInitial = user?.email?.charAt(0).toUpperCase() || 'A';

  return (
    <header className="sticky top-0 z-30 h-[80px] bg-white border-b border-[#e6e1eb] px-4 sm:px-6 flex items-center justify-between gap-4 shadow-2xs">
      {/* 1. Sisi Kiri: Tombol Toggle Sidebar & Breadcrumb Judul */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="p-2 text-[#583682] border border-[#e6e1eb] rounded-lg hover:bg-[#eae2f5] hover:border-[#583682] transition cursor-pointer flex items-center justify-center shrink-0"
          title={sidebarOpen ? 'Tutup Sidebar' : 'Buka Sidebar'}
          aria-label={sidebarOpen ? 'Tutup sidebar' : 'Buka sidebar'}
        >
          {sidebarOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeftOpen className="w-5 h-5" />}
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase text-[#736882] truncate">
            <span>ADMINISTRASI</span>
            <ChevronRight className="w-3 h-3 text-[#bbaecb] shrink-0" />
            <span className="text-[#583682]">{category}</span>
          </div>
          <h1 className="font-display font-bold text-base sm:text-lg text-[#24212b] tracking-tight truncate">
            {title}
          </h1>
        </div>
      </div>

      {/* 2. Sisi Kanan: Profil Administrator */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-full bg-[#583682] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
          {userInitial}
        </div>

        <div className="hidden lg:block text-left text-xs leading-tight">
          <div className="font-bold text-[#24212b] truncate max-w-[150px]" title={user?.email}>
            {user?.email}
          </div>
          <div className="text-[10px] text-[#583682] font-semibold uppercase tracking-wider">
            Admin FIA UNIRA
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="p-2 text-[#595562] hover:text-[#b63b48] hover:bg-[#fbeeed] rounded-lg transition"
          title="Keluar dari akun administrator"
          aria-label="Keluar"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
