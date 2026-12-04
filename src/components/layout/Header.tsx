'use client';

import React from 'react';
import { useAppStore } from '@/store/appStore';
import { Bell } from 'lucide-react';
import { ROLE_LABELS } from '@/lib/constants';
import { TabKey } from './TabBar';
import { TrainTrackLogo } from '@/components/common/TrainTrackLogo';

interface HeaderProps {
  activeTab?: TabKey;
  onOpenNotif?: () => void;
  onOpenProfile?: () => void;
}

function getHeaderContent(tab: TabKey = 'dashboard', role: string) {
  switch (tab) {
    case 'create':
      return {
        title: 'บันทึกงานใหม่',
        badge: 'New Work Log',
        subtitle: 'กรอกรายละเอียดการปฏิบัติงานประจำวัน แนบหลักฐาน และส่งให้พี่เลี้ยงตรวจสอบ',
      };
    case 'my-logs':
      return {
        title: 'งานของฉัน',
        badge: 'My Work Logs',
        subtitle: 'ตรวจสอบประวัติ ติดตามสถานะงานที่ส่ง และดูข้อเสนอแนะจากพี่เลี้ยง',
      };
    case 'reviews':
      if (role === 'mentor') {
        return {
          title: 'ตรวจงานนักศึกษา',
          badge: 'Mentor Review',
          subtitle: 'ตรวจสอบรายละเอียดงาน ยืนยันความถูกต้อง หรือส่งกลับให้นักศึกษาแก้ไข',
        };
      }
      if (role === 'lead') {
        return {
          title: 'อนุมัติขั้นสุดท้าย',
          badge: 'Lead Approval',
          subtitle: 'ตรวจสอบและอนุมัติผลงานขั้นสุดท้าย เพื่อประเมินผลการฝึกงานสมบูรณ์',
        };
      }
      return {
        title: 'รายการตรวจงาน',
        badge: 'Reviews',
        subtitle: 'รายการบันทึกงานที่รอการตรวจสอบและอนุมัติในระบบ',
      };
    case 'admin':
      return {
        title: 'การจัดการระบบ',
        badge: 'Administration',
        subtitle: 'จัดการรายชื่อผู้ใช้ กำหนดบทบาทพี่เลี้ยง/นักศึกษา และหมวดหมู่งาน',
      };
    case 'dashboard':
    default:
      if (role === 'mentor') {
        return {
          title: 'ภาพรวมพี่เลี้ยง',
          badge: 'Mentor',
          subtitle: 'ติดตามบันทึกงานของนักศึกษาที่รอการตรวจสอบและส่งต่อหัวหน้า',
        };
      }
      if (role === 'lead') {
        return {
          title: 'ภาพรวมหัวหน้าทีม',
          badge: 'Lead',
          subtitle: 'ศูนย์พิจารณาอนุมัติงานขั้นสุดท้ายและติดตามความคืบหน้านักศึกษาทั้งทีม',
        };
      }
      if (role === 'admin') {
        return {
          title: 'ภาพรวมระบบ',
          badge: 'Admin',
          subtitle: 'ภาพรวมการทำงาน บัญชีผู้ใช้งาน และสถิติทั้งระบบ',
        };
      }
      return {
        title: 'ภาพรวมการฝึกงาน',
        badge: 'TrainTrack',
        subtitle: 'ติดตามบันทึกการทำงาน สถานะการอนุมัติ และความคืบหน้าของคุณ',
      };
  }
}

export const Header: React.FC<HeaderProps> = ({ activeTab = 'dashboard', onOpenNotif, onOpenProfile }) => {
  const { currentUser, notifications } = useAppStore();
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  // ดึงหัวข้อและคำอธิบายตามแท็บปัจจุบันและบทบาทของผู้ใช้งาน
  const headerInfo = getHeaderContent(activeTab, currentUser.role);

  return (
    <header className="px-4 sm:px-6 pt-3 pb-2 transition-all z-20">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Dynamic Page Title & Subtitle based on Active Tab and Role */}
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile / Hybrid App Icon displayed on smaller screens where sidebar is hidden */}
            <div className="lg:hidden shrink-0">
              <TrainTrackLogo variant="app-icon" size={34} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                  {headerInfo.title}
                </h1>
                {headerInfo.badge && (
                  <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E6F4EE] text-[#145C4E] border border-[#C6E6D6] shrink-0">
                    {headerInfo.badge}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-[13px] text-slate-500 font-medium truncate mt-0.5">
                {headerInfo.subtitle}
              </p>
            </div>
          </div>

          {/* Right: Notification Bell & User Avatar */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Notification Bell */}
            <button
              onClick={onOpenNotif}
              className="relative w-10 h-10 rounded-xl bg-white border border-[#E4E7E3] hover:border-[#19705F]/40 hover:bg-[#F8F9F7] active:scale-95 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-all shadow-sm"
              title="การแจ้งเตือน"
              aria-label={unreadCount > 0 ? `การแจ้งเตือน ${unreadCount} รายการใหม่` : 'การแจ้งเตือน'}
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#19705F] text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#F4F5F3] tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* User Avatar with status dot */}
            <button
              onClick={onOpenProfile}
              className="flex items-center gap-2.5 h-10 pl-1.5 pr-2.5 rounded-xl bg-white border border-[#E4E7E3] hover:border-[#19705F]/40 hover:bg-[#F8F9F7] active:scale-[0.98] transition-all shadow-sm group cursor-pointer"
              title="คลิกเพื่อดูโปรไฟล์"
            >
              <div className="relative">
                <div className="w-7 h-7 rounded-lg bg-[#19705F] flex items-center justify-center text-white font-bold text-xs transition-colors group-hover:bg-[#145C4E]">
                  {currentUser.full_name ? currentUser.full_name.charAt(0) : 'U'}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#2BA185] border-2 border-white" />
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-slate-900 group-hover:text-[#145C4E] leading-tight">
                  {currentUser.full_name.split(' ')[0]}
                </p>
                <p className="text-[10px] text-slate-500 leading-tight mt-0.5">
                  {ROLE_LABELS[currentUser.role]?.split(' ')[0]}
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
