'use client';

import React, { useState, useMemo } from 'react';
import { useAppStore } from '@/store/appStore';
import { WorkLog, WorkLogStatus } from '@/lib/types';
import { WorkLogCard } from '@/components/work-log/WorkLogCard';
import { STATUS_LABELS } from '@/lib/constants';
import { exportWorkLogsToCsv, exportWorkLogsToPdf } from '@/lib/utils';
import { Download, FileText } from 'lucide-react';

interface Props {
  onSelectLog: (log: WorkLog) => void;
}

export const MyLogsView: React.FC<Props> = ({ onSelectLog }) => {
  const { currentUser, workLogs } = useAppStore();
  const [filter, setFilter] = useState<'all' | WorkLogStatus>('all');

  // เรียงลำดับงานของฉันจากบนลงล่าง (รายการล่าสุดอยู่บนสุดเสมอ)
  const myLogs = useMemo(() => {
    return workLogs
      .filter((l) => l.trainee_id === currentUser.id)
      .sort((a, b) => {
        const dateA = new Date(a.work_date || a.created_at).getTime();
        const dateB = new Date(b.work_date || b.created_at).getTime();
        if (dateB !== dateA) return dateB - dateA;
        return new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime();
      });
  }, [workLogs, currentUser.id]);

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return myLogs;
    return myLogs.filter((l) => l.status === filter);
  }, [myLogs, filter]);

  const filterTabs: { key: 'all' | WorkLogStatus; label: string }[] = [
    { key: 'all', label: 'ทั้งหมด' },
    { key: 'draft', label: STATUS_LABELS.draft },
    { key: 'pending_mentor', label: STATUS_LABELS.pending_mentor },
    { key: 'pending_lead', label: STATUS_LABELS.pending_lead },
    { key: 'revision_required', label: STATUS_LABELS.revision_required },
    { key: 'approved', label: STATUS_LABELS.approved },
  ];

  return (
    <div className="space-y-5 pb-24">
      {/* Filter Tabs แนวนอน + ปุ่ม Export CSV สำหรับนักศึกษา */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 no-scrollbar">
          {filterTabs.map((tab) => {
            const isActive = filter === tab.key;
            const count = tab.key === 'all' 
              ? myLogs.length 
              : myLogs.filter((l) => l.status === tab.key).length;

            return (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 shadow-card'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`text-[11px] px-1.5 py-0.2 rounded-full font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportWorkLogsToPdf(filteredLogs, currentUser)}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-emerald-50 disabled:bg-slate-100 text-[#19705F] disabled:text-slate-400 border border-[#19705F]/30 shadow-xs transition cursor-pointer disabled:cursor-not-allowed"
            title="ออกรายงานสรุปผลฝึกงานเป็น PDF"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() => exportWorkLogsToCsv(filteredLogs, 'traintrack_my_logs')}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#19705F] hover:bg-[#145C4E] disabled:bg-slate-300 text-white shadow-xs transition cursor-pointer disabled:cursor-not-allowed"
            title="ส่งออกบันทึกงานของคุณเป็นไฟล์ CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV ({filteredLogs.length})</span>
          </button>
        </div>
      </div>

      {/* รายการงาน */}
      <div className="space-y-3.5">
        {filteredLogs.length > 0 ? (
          filteredLogs.map((log) => (
            <WorkLogCard key={log.id} log={log} onClick={() => onSelectLog(log)} />
          ))
        ) : (
          <div className="p-10 text-center bg-white border border-dashed border-slate-200 rounded-3xl">
            <p className="text-sm text-slate-500 font-medium">ไม่พบงานในสถานะนี้</p>
          </div>
        )}
      </div>
    </div>
  );
};
