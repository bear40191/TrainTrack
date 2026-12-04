'use client';

import React from 'react';
import { useAppStore } from '@/store/appStore';
import { TabKey } from './TabBar';
import {
  PanelsTopLeft,
  PlusCircle,
  ClipboardList,
  CheckSquare,
  Shield,
  User,
  LogOut,
} from 'lucide-react';
import { TrainTrackLogo } from '@/components/common/TrainTrackLogo';

interface Props {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  onOpenProfile: () => void;
  onLogout: () => void;
}

interface NavTooltipProps {
  en: string;
  th: string;
  badge?: number;
}

const NavTooltip: React.FC<NavTooltipProps> = ({ en, th, badge }) => (
  <div className="pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 flex items-center opacity-0 group-hover:opacity-100 scale-95 group-hover:scale-100 -translate-x-1 group-hover:translate-x-0 transition-all duration-150 ease-out z-50 whitespace-nowrap">
    {/* Clean light pill matching reference image */}
    <div className="px-2.5 py-1 rounded-md bg-[#EDEBE6] text-[#111111] shadow-md border border-[#D5D2CA] flex items-center gap-1.5">
      <span className="text-[11px] font-black uppercase tracking-wider text-[#111111]">
        {en}
      </span>
      {th && (
        <>
          <span className="w-1 h-1 rounded-full bg-[#99968E]" />
          <span className="text-[10px] text-[#55524A] font-semibold tracking-normal normal-case">
            {th}
          </span>
        </>
      )}
      {badge !== undefined && badge > 0 && (
        <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[#19705F] text-white text-[9px] font-black tabular-nums">
          {badge}
        </span>
      )}
    </div>
  </div>
);

export const SidebarRail: React.FC<Props> = ({
  activeTab,
  onTabChange,
  onOpenProfile,
  onLogout,
}) => {
  const { currentUser, notifications, markAllNotificationsAsRead } = useAppStore();

  const isTrainee = currentUser.role === 'trainee';
  const isMentor = currentUser.role === 'mentor';
  const isLead = currentUser.role === 'lead';
  const isAdmin = currentUser.role === 'admin';

  // นับจำนวนข้อความแจ้งเตือนที่ยังไม่อ่านของบัญชีที่ล็อกอินอยู่จริง
  const unreadCount = notifications.filter(
    (n) => n.user_id === currentUser.id && !n.is_read
  ).length;
  const unreadLabel = unreadCount > 9 ? '9+' : unreadCount;

  return (
    <aside className="hidden lg:flex flex-col items-center justify-between w-[60px] py-4 my-2.5 ml-3 bg-[#19705F] text-white rounded-[22px] shadow-[0_12px_30px_rgba(25,112,95,0.22)] shrink-0 z-40 border border-[#145C4E] h-[calc(100vh-20px)]">
      {/* Brand Logo Top - Interlocking TT Logo */}
      <div className="flex flex-col items-center gap-5">
        <button
          onClick={() => onTabChange('dashboard')}
          className="relative group w-10 h-10 rounded-xl bg-[#0E3E35] border border-[#2BA185]/40 flex items-center justify-center text-white shadow-sm transition-all hover:bg-[#0B332C] active:scale-95"
          aria-label="TrainTrack Home"
        >
          <TrainTrackLogo variant="icon" size={24} colorMode="white-mint" />
          <NavTooltip en="TRAINTRACK" th="หน้าหลัก" />
        </button>

        {/* Navigation Items (Accent Mint highlight against Dark Pine) */}
        <nav className="flex flex-col items-center gap-2">
          {/* Dashboard / Overview */}
          <button
            onClick={() => onTabChange('dashboard')}
            className={`relative group w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-95 ${
              activeTab === 'dashboard'
                ? 'bg-[#6FD098] text-[#0E3E35] shadow-sm font-bold'
                : 'text-white/75 hover:text-white hover:bg-white/12'
            }`}
            aria-label="Overview"
          >
            <PanelsTopLeft className="w-[18px] h-[18px] stroke-[2.2]" />
            <NavTooltip en="OVERVIEW" th="ภาพรวม" />
          </button>

          {/* Create Log (Trainee & Admin) */}
          {(isTrainee || isAdmin) && (
            <button
              onClick={() => onTabChange('create')}
              className={`relative group w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-95 ${
                activeTab === 'create'
                  ? 'bg-[#6FD098] text-[#0E3E35] shadow-sm font-bold'
                  : 'text-white/75 hover:text-white hover:bg-white/12'
              }`}
              aria-label="New Work Log"
            >
              <PlusCircle className="w-[18px] h-[18px]" />
              <NavTooltip en="NEW LOG" th="บันทึกงานใหม่" />
            </button>
          )}

          {/* My Logs (Trainee & Admin) */}
          {(isTrainee || isAdmin) && (
            <button
              onClick={() => {
                if (isTrainee) markAllNotificationsAsRead();
                onTabChange('my-logs');
              }}
              className={`relative group w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-95 ${
                activeTab === 'my-logs'
                  ? 'bg-[#6FD098] text-[#0E3E35] shadow-sm font-bold'
                  : 'text-white/75 hover:text-white hover:bg-white/12'
              }`}
              aria-label="My Work Logs"
            >
              <ClipboardList className="w-[18px] h-[18px]" />
              {isTrainee && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#6FD098] text-[#0E3E35] text-[10px] font-bold flex items-center justify-center border border-[#19705F] tabular-nums">
                  {unreadLabel}
                </span>
              )}
              <NavTooltip en="MY LOGS" th="งานของฉัน" badge={isTrainee ? unreadCount : undefined} />
            </button>
          )}

          {/* Reviews (Mentor / Lead) */}
          {(isMentor || isLead) && (
            <button
              onClick={() => {
                markAllNotificationsAsRead();
                onTabChange('reviews');
              }}
              className={`relative group w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-95 ${
                activeTab === 'reviews'
                  ? 'bg-[#6FD098] text-[#0E3E35] shadow-sm font-bold'
                  : 'text-white/75 hover:text-white hover:bg-white/12'
              }`}
              aria-label="Reviews"
            >
              <CheckSquare className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#6FD098] text-[#0E3E35] text-[10px] font-bold flex items-center justify-center border border-[#19705F] tabular-nums">
                  {unreadLabel}
                </span>
              )}
              <NavTooltip en="REVIEWS" th="ตรวจงาน" badge={unreadCount} />
            </button>
          )}
        </nav>
      </div>

      {/* Bottom Actions: Admin (above Profile), Profile & Logout */}
      <div className="flex flex-col items-center gap-2">
        {isAdmin && (
          <button
            onClick={() => {
              markAllNotificationsAsRead();
              onTabChange('admin');
            }}
            className={`relative group w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-95 ${
              activeTab === 'admin'
                ? 'bg-[#6FD098] text-[#0E3E35] shadow-sm font-bold'
                : 'text-white/75 hover:text-white hover:bg-white/12'
            }`}
            aria-label="Admin Console"
          >
            <Shield className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#6FD098] text-[#0E3E35] text-[10px] font-bold flex items-center justify-center border border-[#19705F] tabular-nums">
                {unreadLabel}
              </span>
            )}
            <NavTooltip en="ADMIN" th="ดูแลระบบ" badge={unreadCount} />
          </button>
        )}
        <button
          onClick={onOpenProfile}
          className="relative group w-10 h-10 rounded-xl flex items-center justify-center text-white/75 hover:text-white hover:bg-white/12 active:scale-95 transition-all"
          aria-label="User Profile"
        >
          <User className="w-[18px] h-[18px]" />
          <NavTooltip en="PROFILE" th="ข้อมูลส่วนตัว" />
        </button>

        <button
          onClick={onLogout}
          className="relative group w-10 h-10 rounded-xl flex items-center justify-center text-white/75 hover:text-rose-200 hover:bg-rose-950/35 active:scale-95 transition-all"
          aria-label="Logout"
        >
          <LogOut className="w-[18px] h-[18px]" />
          <NavTooltip en="LOGOUT" th="ออกจากระบบ" />
        </button>
      </div>
    </aside>
  );
};
