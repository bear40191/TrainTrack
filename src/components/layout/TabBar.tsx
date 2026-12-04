'use client';

import React from 'react';
import { useAppStore } from '@/store/appStore';
import { PanelsTopLeft, PlusCircle, CheckSquare, ClipboardList, Shield } from 'lucide-react';

export type TabKey = 'dashboard' | 'create' | 'my-logs' | 'reviews' | 'admin';

interface Props {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
}

export const TabBar: React.FC<Props> = ({ activeTab, onTabChange }) => {
  const { currentUser, notifications, markAllNotificationsAsRead } = useAppStore();

  // นับจำนวนข้อความแจ้งเตือนที่ยังไม่อ่านของบัญชีที่ล็อกอินอยู่จริง
  const unreadCount = notifications.filter(
    (n) => n.user_id === currentUser.id && !n.is_read
  ).length;
  const unreadLabel = unreadCount > 9 ? '9+' : unreadCount;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E7E3] px-3 py-2 pb-5 safe-bottom shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
      <div className="max-w-xl mx-auto flex items-center justify-around gap-1.5">
        {/* หน้าหลัก / ภาพรวม */}
        <button
          onClick={() => onTabChange('dashboard')}
          className={`flex-1 min-h-[48px] flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl transition-all duration-150 active:scale-[0.97] ${activeTab === 'dashboard'
              ? 'bg-[#E6F4EE] text-[#145C4E] font-bold border border-[#C6E6D6]'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
            }`}
        >
          <PanelsTopLeft className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] font-semibold">ภาพรวม</span>
        </button>

        {/* บันทึกงานใหม่ (นักศึกษา และ Admin) */}
        {(currentUser.role === 'trainee' || currentUser.role === 'admin') && (
          <button
            onClick={() => onTabChange('create')}
            className={`flex-1 min-h-[48px] flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl transition-all duration-150 active:scale-[0.97] ${activeTab === 'create'
                ? 'bg-[#19705F] text-white font-bold shadow-sm'
                : 'text-[#145C4E] bg-[#F0F9F4] hover:bg-[#E6F4EE] border border-[#C6E6D6]'
              }`}
          >
            <PlusCircle className="w-5 h-5 mb-0.5" />
            <span className="text-[11px] font-bold">บันทึกงาน</span>
          </button>
        )}

        {/* งานของฉัน (นักศึกษา และ Admin) */}
        {(currentUser.role === 'trainee' || currentUser.role === 'admin') && (
          <button
            onClick={() => {
              if (currentUser.role === 'trainee') markAllNotificationsAsRead();
              onTabChange('my-logs');
            }}
            className={`flex-1 min-h-[48px] flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl transition-all duration-150 active:scale-[0.97] ${activeTab === 'my-logs'
                ? 'bg-[#E6F4EE] text-[#145C4E] font-bold border border-[#C6E6D6]'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
              }`}
          >
            <div className="relative">
              <ClipboardList className="w-5 h-5 mb-0.5" />
              {currentUser.role === 'trainee' && unreadCount > 0 && (
                <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 bg-[#19705F] text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                  {unreadLabel}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold">งานของฉัน</span>
          </button>
        )}

        {/* เมนูตรวจงาน (สำหรับ พี่เลี้ยง และ หัวหน้าพี่เลี้ยง) */}
        {(currentUser.role === 'mentor' || currentUser.role === 'lead') && (
          <button
            onClick={() => {
              markAllNotificationsAsRead();
              onTabChange('reviews');
            }}
            className={`flex-1 min-h-[48px] relative flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl transition-all duration-150 active:scale-[0.97] ${activeTab === 'reviews'
                ? 'bg-[#E6F4EE] text-[#145C4E] font-bold border border-[#C6E6D6]'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
              }`}
          >
            <div className="relative">
              <CheckSquare className="w-5 h-5 mb-0.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 bg-[#19705F] text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                  {unreadLabel}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold">
              {currentUser.role === 'mentor' ? 'รอตรวจงาน' : 'รออนุมัติ'}
            </span>
          </button>
        )}

        {/* ผู้ดูแลระบบ */}
        {currentUser.role === 'admin' && (
          <button
            onClick={() => {
              markAllNotificationsAsRead();
              onTabChange('admin');
            }}
            className={`flex-1 min-h-[48px] flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl transition-all duration-150 active:scale-[0.97] ${activeTab === 'admin'
                ? 'bg-[#E6F4EE] text-[#145C4E] font-bold border border-[#C6E6D6]'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
              }`}
          >
            <div className="relative">
              <Shield className="w-5 h-5 mb-0.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 bg-[#19705F] text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                  {unreadLabel}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold">ผู้ดูแล</span>
          </button>
        )}
      </div>
    </nav>
  );
};
