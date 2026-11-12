import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminSpssMonitorPage } from './AdminSpssMonitorPage';
import { AdminNvivoPage } from './AdminNvivoPage';
import { AdminPolicyBriefPage } from './AdminPolicyBriefPage';
import { AdminThesesPage } from './AdminThesesPage';
import { FileSpreadsheet, BookOpen, FileCode2, GraduationCap } from 'lucide-react';

export const AdminServicesHubPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'spss' | 'nvivo' | 'policy-brief' | 'theses'>(
    tabParam === 'nvivo'
      ? 'nvivo'
      : tabParam === 'policy-brief'
      ? 'policy-brief'
      : tabParam === 'theses'
      ? 'theses'
      : 'spss'
  );

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'nvivo' || t === 'policy-brief' || t === 'theses' || t === 'spss') {
      setActiveTab(t as any);
    }
  }, [searchParams]);

  const handleTabChange = (tab: 'spss' | 'nvivo' | 'policy-brief' | 'theses') => {
    setActiveTab(tab);
    if (tab === 'spss') {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Navigasi Terpadu: Modul Laboratorium & Riset */}
      <div className="flex items-center gap-1 p-1 bg-[#f4effa] rounded-lg w-fit border border-[#e6e1eb] flex-wrap">
        <button
          type="button"
          onClick={() => handleTabChange('spss')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'spss'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[#287a58]" />
          <span>Laboratorium SPSS</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('nvivo')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'nvivo'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-[#583682]" />
          <span>Laboratorium NVivo</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('policy-brief')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'policy-brief'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <FileCode2 className="w-3.5 h-3.5 text-[#3b82f6]" />
          <span>Policy Brief</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('theses')}
          className={`px-4 py-2 text-xs font-bold rounded-md flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'theses'
              ? 'bg-white text-[#583682] shadow-xs'
              : 'text-[#706a7c] hover:text-[#24212b]'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5 text-[#f59e0b]" />
          <span>Repositori Skripsi</span>
        </button>
      </div>

      {activeTab === 'spss' && <AdminSpssMonitorPage />}
      {activeTab === 'nvivo' && <AdminNvivoPage />}
      {activeTab === 'policy-brief' && <AdminPolicyBriefPage />}
      {activeTab === 'theses' && <AdminThesesPage />}
    </div>
  );
};
