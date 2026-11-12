import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';

export const AdminLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cat_admin_sidebar_open');
      if (saved !== null) return saved === 'true';
      return window.innerWidth >= 1024;
    }
    return true;
  });
  const location = useLocation();

  const toggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('cat_admin_sidebar_open', String(next));
      }
      return next;
    });
  };

  const getPageMeta = (pathname: string): { title: string; category: string } => {
    if (pathname.includes('/admin/dashboard')) {
      return { title: 'Dashboard Utama', category: 'UTAMA' };
    }
    if (pathname.includes('/admin/questions')) {
      return { title: 'Bank Soal Ujian', category: 'PELAKSANAAN UJIAN' };
    }
    if (
      pathname.includes('/admin/exams') ||
      pathname.includes('/admin/subtests') ||
      pathname.includes('/admin/categories')
    ) {
      return { title: 'Paket Ujian & Subtes', category: 'PELAKSANAAN UJIAN' };
    }
    if (pathname.includes('/admin/schedules')) {
      return { title: 'Jadwal Sesi & Pengawasan', category: 'PELAKSANAAN UJIAN' };
    }
    if (pathname.includes('/admin/participants')) {
      return { title: 'Data Peserta Ujian', category: 'PELAKSANAAN UJIAN' };
    }
    if (pathname.includes('/admin/results')) {
      return { title: 'Hasil Ujian & Evaluasi', category: 'PELAKSANAAN UJIAN' };
    }
    if (
      pathname.includes('/admin/services/theses') ||
      pathname.includes('/admin/theses') ||
      pathname.includes('/admin/skripsi') ||
      pathname.includes('/admin/tesis')
    ) {
      return { title: 'Repositori Skripsi S1', category: 'LAYANAN & LABORATORIUM' };
    }
    if (pathname.includes('/admin/spss') || pathname.includes('/admin/services/spss')) {
      return { title: 'Monitoring Praktek SPSS', category: 'LAYANAN & LABORATORIUM' };
    }
    if (pathname.includes('/admin/nvivo') || pathname.includes('/admin/services/nvivo')) {
      return { title: 'Monitoring Praktek NVivo', category: 'LAYANAN & LABORATORIUM' };
    }
    if (pathname.includes('/admin/policy-brief') || pathname.includes('/admin/services/policy-brief')) {
      return { title: 'Ringkasan Kebijakan & Policy Brief', category: 'LAYANAN & LABORATORIUM' };
    }
    if (pathname.includes('/admin/services/competency')) {
      return { title: 'Pusat Layanan Kompetensi', category: 'LAYANAN & LABORATORIUM' };
    }
    if (
      pathname.includes('/admin/activity-log') ||
      pathname.includes('/admin/notifications')
    ) {
      return { title: 'Log Jejak Audit & Notifikasi', category: 'TATA KELOLA & SISTEM' };
    }
    if (pathname.includes('/admin/users')) {
      return { title: 'Kelola Akun Pengguna', category: 'TATA KELOLA & SISTEM' };
    }
    if (pathname.includes('/admin/settings')) {
      return { title: 'Pengaturan Sistem & Server', category: 'TATA KELOLA & SISTEM' };
    }
    return { title: 'Panel Administrasi', category: 'SISTEM' };
  };

  const pageMeta = getPageMeta(location.pathname);

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#24212b] flex">
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
          sidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
        }`}
      >
        <AdminHeader
          title={pageMeta.title}
          category={pageMeta.category}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
        />
        <main className="flex-1 p-6 md:p-8 overflow-x-hidden">
          <Outlet />
        </main>
        <footer className="mt-auto py-3 px-6 md:px-8 border-t border-[#e6e1eb] bg-white text-[11px] text-[#8e859b] flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#583682]">LOGIC: Leadership, Governance, Innovation, & Connectifity</span>
            <span className="text-[#dcd6e5]">·</span>
            <span>Panel Administrasi FIA Universitas Madura</span>
          </div>
          <div>
            <span>Versi 2.4 Enterprise Hub</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
