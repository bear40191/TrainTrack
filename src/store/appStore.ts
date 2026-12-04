import { create } from 'zustand';
import { Profile, Role, WorkLog, AppNotification, ApprovalAction, Comment as AppComment } from '@/lib/types';
import { DEFAULT_CATEGORIES } from '@/lib/constants';
import { verifyPassword, hashPassword, validatePasswordPolicy } from '@/lib/password';
import { getSessionExpiryMs } from '@/lib/session-window';
import { sendWebPushToUser } from '@/services/pushNotification';
import {
  fetchWorkLogsFromDb,
  fetchProfilesFromDb,
  fetchCategoriesFromDb,
  dbCreateWorkLog,
  dbUpdateWorkLog,
  dbDeleteWorkLog,
  dbAddApprovalAction,
  dbAddComment,
  dbUpsertProfile,
  dbUpdateProfile,
  dbDeleteProfile,
  dbUpdateProfilePassword,
  dbAddCategory,
  dbRemoveCategory,
  dbSyncWorkLogAttachments,
  fetchNotificationsFromDb,
  dbCreateNotification,
  dbMarkNotificationAsRead,
  dbMarkAllNotificationsAsRead,
} from '@/services/db';

const persistNotifications = (notifs: AppNotification[]) => {
  notifs.forEach((n) => {
    void dbCreateNotification(n);
    sendWebPushToUser(n.user_id, n.title, n.body);
  });
};



// รายชื่อพี่เลี้ยงหลายคน (Mentor List)
export const MOCK_MENTORS: Profile[] = [
  {
    id: 'user-mentor-1',
    full_name: 'พี่สมชาย ชูใจ (พี่เลี้ยงฝั่ง Frontend)',
    email: 'somchai.frontend@traintrack.app',
    role: 'mentor',
    team_id: 'team-mobile-1',
    mentor_id: null,
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    position: 'Senior Frontend Developer',
    created_at: new Date().toISOString(),
  },
  {
    id: 'user-mentor-2',
    full_name: 'พี่วิภาดา ศรีกุล (พี่เลี้ยงฝั่ง Backend & Database)',
    email: 'vipada.backend@traintrack.app',
    role: 'mentor',
    team_id: 'team-mobile-1',
    mentor_id: null,
    avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    position: 'Lead Backend Engineer',
    created_at: new Date().toISOString(),
  },
  {
    id: 'user-mentor-3',
    full_name: 'พี่อานนท์ มั่นคง (พี่เลี้ยงฝั่ง DevOps & Native Plugin)',
    email: 'arnon.devops@traintrack.app',
    role: 'mentor',
    team_id: 'team-mobile-1',
    mentor_id: null,
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    position: 'DevOps & Mobile Specialist',
    created_at: new Date().toISOString(),
  },
];


export const MOCK_USERS: Record<Role, Profile> = {
  trainee: {
    id: 'user-trainee-1',
    full_name: 'กิตติศักดิ์ พัฒนาดี (นักศึกษาฝึกงาน)',
    email: 'kittisak.trainee@traintrack.app',
    role: 'trainee',
    team_id: 'team-mobile-1',
    mentor_id: 'user-mentor-1',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    created_at: new Date().toISOString(),
  },
  mentor: MOCK_MENTORS[0],
  lead: {
    id: 'user-lead-1',
    full_name: 'หัวหน้าวีระ ชัยชนะ (หัวหน้าพี่เลี้ยง)',
    email: 'veera.lead@traintrack.app',
    role: 'lead',
    team_id: 'team-mobile-1',
    mentor_id: null,
    avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    created_at: new Date().toISOString(),
  },
  admin: {
    id: 'user-admin-1',
    full_name: 'ผู้ดูแลระบบสูงสุด (System Admin)',
    email: 'admin@traintrack.app',
    role: 'admin',
    team_id: null,
    mentor_id: null,
    avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
    created_at: new Date().toISOString(),
  },
};

export const INITIAL_TRAINEES: Profile[] = [
  MOCK_USERS.trainee,
  {
    id: 'user-trainee-2',
    full_name: 'ณิชา มณีรัตน์ (นักศึกษาฝึกงาน)',
    email: 'nicha.backend@traintrack.app',
    role: 'trainee',
    team_id: 'team-mobile-1',
    mentor_id: 'user-mentor-2',
    avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    position: 'Backend Developer Intern',
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 'user-trainee-3',
    full_name: 'ธนกฤต สุขเกษม (นักศึกษาฝึกงาน)',
    email: 'thanakrit.devops@traintrack.app',
    role: 'trainee',
    team_id: 'team-mobile-1',
    mentor_id: 'user-mentor-3',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    position: 'Mobile DevOps Intern',
    created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
];

export const INITIAL_LEADS: Profile[] = [
  MOCK_USERS.lead,
];

export const ALL_DEMO_USERS: Profile[] = [
  ...INITIAL_TRAINEES,
  ...MOCK_MENTORS,
  ...INITIAL_LEADS,
  MOCK_USERS.admin,
];

const INITIAL_LOGS: WorkLog[] = [
  {
    id: 'log-2',
    trainee_id: 'user-trainee-1',
    assigned_mentor_id: 'user-mentor-1',
    work_date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    title: 'เชื่อมต่อหน้าเข้าสู่ระบบและสร้างหน้าบันทึกประจำวัน',
    description: 'เขียนฟอร์มบันทึกการทำงาน เพิ่มระบบอัปโหลดรูปภาพตัวอย่าง และจัดการสถานะฟอร์มตามที่กำหนด',
    hours_spent: 8,
    status: 'pending_mentor',
    category: 'พัฒนาระบบ (Development)',
    revision_count: 0,
    submitted_at: new Date(Date.now() - 86400000).toISOString(),
    approved_at: null,
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date(Date.now() - 86400000).toISOString(),
    trainee: MOCK_USERS.trainee,
    assigned_mentor: MOCK_MENTORS[0],
    attachments: [],
    comments: [],
    approval_actions: [
      {
        id: 'act-2-1',
        work_log_id: 'log-2',
        actor_id: 'user-trainee-1',
        action: 'submit',
        from_status: 'draft',
        to_status: 'pending_mentor',
        note: null,
        created_at: new Date(Date.now() - 86400000).toISOString(),
        actor: MOCK_USERS.trainee
      }
    ]
  },
  {
    id: 'log-1',
    trainee_id: 'user-trainee-1',
    assigned_mentor_id: 'user-mentor-3',
    work_date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
    title: 'ศึกษาโครงสร้าง Capacitor และทำความเข้าใจ Native Plugin',
    description: 'ได้ลองทดสอบติดตั้ง Camera plugin และ Geolocation บนระบบจำลอง Android พร้อมจดสรุปข้อจำกัดเรื่อง Permission',
    hours_spent: 7,
    status: 'approved',
    category: 'ค้นคว้าข้อมูล/เรียนรู้',
    revision_count: 0,
    submitted_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    approved_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    trainee: MOCK_USERS.trainee,
    assigned_mentor: MOCK_MENTORS[2],
    attachments: [
      {
        id: 'att-1',
        work_log_id: 'log-1',
        file_name: 'capacitor_test_screenshot.png',
        file_url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600',
        file_type: 'image',
        file_size: 1024 * 450,
        created_at: new Date().toISOString()
      }
    ],
    comments: [
      {
        id: 'c-1',
        work_log_id: 'log-1',
        author_id: 'user-mentor-3',
        content: 'พี่อานนท์ตรวจแล้ว สรุปได้ละเอียดดีมากครับ ส่งต่อให้หัวหน้า',
        is_system: false,
        created_at: new Date(Date.now() - 86400000 * 1.5).toISOString(),
        author: MOCK_MENTORS[2]
      },
      {
        id: 'c-2',
        work_log_id: 'log-1',
        author_id: 'user-lead-1',
        content: 'อนุมัติเรียบร้อย เริ่มลงมือเขียนโค้ดจริงในสปรินต์นี้ได้เลย',
        is_system: false,
        created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
        author: MOCK_USERS.lead
      }
    ],
    approval_actions: [
      {
        id: 'act-1',
        work_log_id: 'log-1',
        actor_id: 'user-trainee-1',
        action: 'submit',
        from_status: 'draft',
        to_status: 'pending_mentor',
        note: null,
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
        actor: MOCK_USERS.trainee
      },
      {
        id: 'act-2',
        work_log_id: 'log-1',
        actor_id: 'user-mentor-3',
        action: 'approve',
        from_status: 'pending_mentor',
        to_status: 'pending_lead',
        note: 'ผ่านเกณฑ์เรียบร้อย',
        created_at: new Date(Date.now() - 86400000 * 1.5).toISOString(),
        actor: MOCK_MENTORS[2]
      },
      {
        id: 'act-3',
        work_log_id: 'log-1',
        actor_id: 'user-lead-1',
        action: 'approve',
        from_status: 'pending_lead',
        to_status: 'approved',
        note: 'อนุมัติขั้นสุดท้าย',
        created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
        actor: MOCK_USERS.lead
      }
    ]
  }
];

interface AppState {
  currentUser: Profile;
  admins: Profile[];
  mentors: Profile[];
  leads: Profile[];
  trainees: Profile[];
  workLogs: WorkLog[];
  categories: string[];
  notifications: AppNotification[];
  isAuthenticated: boolean;
  userPasswords: Record<string, string>;
  login: (email: string, password?: string) => boolean;
  loginWithServer: (email: string, password: string) => Promise<boolean>;
  completeServerLogin: (profile: Profile) => void;
  logout: () => void;
  restoreSession: () => void;
  changePassword: (email: string, newPassword: string) => { success: boolean; message: string };
  updateUserPassword: (email: string, hashedOrPlain: string) => void;
  // Actions
  switchRole: (role: Role, mentorId?: string) => void;
  selectSpecificMentor: (mentorId: string) => void;
  addCategory: (name: string) => void;
  removeCategory: (name: string) => void;
  // Trainee Management (สำหรับ Admin / Lead)
  addTrainee: (data: { full_name: string; email: string; position?: string; mentor_id?: string | null }) => { success: boolean; message: string };
  updateTrainee: (id: string, updates: Partial<Profile>) => void;
  removeTrainee: (id: string) => void;
  assignMentorToTrainee: (traineeId: string, mentorId: string | null) => void;
  // Mentor Management (เพิ่ม / แก้ไข / ลด พี่เลี้ยง)
  addMentor: (data: { full_name: string; email: string; position?: string; avatar_url?: string }) => { success: boolean; message: string };
  updateMentor: (id: string, updates: Partial<Profile>) => void;
  removeMentor: (id: string) => { success: boolean; message: string };
  // Lead Management (เพิ่ม / แก้ไข / ลด หัวหน้า)
  addLead: (data: { full_name: string; email: string; position?: string; avatar_url?: string }) => { success: boolean; message: string };
  updateLead: (id: string, updates: Partial<Profile>) => void;
  removeLead: (id: string) => { success: boolean; message: string };
  // WorkLog Actions
  createWorkLog: (log: Omit<WorkLog, 'id' | 'created_at' | 'updated_at' | 'revision_count' | 'trainee'>) => void;
  updateWorkLog: (id: string, updates: Partial<WorkLog>) => void;
  deleteWorkLog: (id: string) => void;
  submitWorkLog: (id: string) => void;
  mentorApprove: (id: string, note?: string) => void;
  mentorApproveAll: (ids?: string[]) => void;
  mentorReject: (id: string, note: string) => void;
  leadApprove: (id: string, note?: string) => void;
  leadApproveAll: (ids?: string[]) => void;
  leadReject: (id: string, note: string) => void;
  addComment: (logId: string, content: string) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  // Database Sync
  isDbConnected: boolean;
  syncFromSupabase: () => Promise<void>;
}

// ระบบจดจำการล็อกอิน: session หมดอายุทุกเที่ยงคืนตรงตามเวลาไทย
const SESSION_KEY = 'traintrack_session_v1';

const getAllUsers = (
  state: Pick<AppState, 'trainees' | 'mentors' | 'leads' | 'admins'>
): Profile[] => [...state.trainees, ...state.mentors, ...state.leads, ...state.admins];

let sessionExpiryTimer: ReturnType<typeof setTimeout> | null = null;

const clearSessionExpiryTimer = () => {
  if (sessionExpiryTimer) {
    clearTimeout(sessionExpiryTimer);
    sessionExpiryTimer = null;
  }
};

/** ตั้งเวลาให้ออกจากระบบทันทีเมื่อถึงเที่ยงคืน (แม้ไม่ได้ refresh หน้า) */
const scheduleSessionExpiry = (expiresAt: number) => {
  if (typeof window === 'undefined') return;
  clearSessionExpiryTimer();
  sessionExpiryTimer = setTimeout(() => {
    sessionExpiryTimer = null;
    useAppStore.getState().logout();
  }, Math.max(0, expiresAt - Date.now()));
};

const saveSessionToStorage = (email: string) => {
  if (typeof window === 'undefined') return;
  const expiresAt = getSessionExpiryMs();
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        email: email.trim().toLowerCase(),
        timestamp: Date.now(),
        expiresAt,
      })
    );
  } catch {
    return;
  }
  scheduleSessionExpiry(expiresAt);
};

let inflightSync: Promise<void> | null = null;

// บัญชีทดลอง: เก็บเฉพาะ PBKDF2 hash ของรหัสผ่านเริ่มต้น (ห้ามเก็บ plain text)
const DEMO_DEFAULT_PASSWORD_HASH = hashPassword('123456');

export const useAppStore = create<AppState>((set, get) => ({
  isAuthenticated: false,
  isDbConnected: false,

  syncFromSupabase: async () => {
    if (inflightSync) return inflightSync;
    inflightSync = (async () => {
      try {
        const [dbLogs, dbProfiles, dbCategories, dbNotifications] = await Promise.all([
          fetchWorkLogsFromDb(),
          fetchProfilesFromDb(),
          fetchCategoriesFromDb(),
          fetchNotificationsFromDb(),
        ]);

        set((state) => {
          const nextState: Partial<AppState> = {};

          if (dbProfiles && dbProfiles.length > 0) {
            nextState.isDbConnected = true;
            const trainees = dbProfiles.filter((p) => p.role === 'trainee');
            const mentors = dbProfiles.filter((p) => p.role === 'mentor');
            const leads = dbProfiles.filter((p) => p.role === 'lead');
            const admins = dbProfiles.filter((p) => p.role === 'admin');
            if (trainees.length > 0) nextState.trainees = trainees;
            if (mentors.length > 0) nextState.mentors = mentors;
            if (leads.length > 0) nextState.leads = leads;
            if (admins.length > 0) nextState.admins = admins;

            // ซิงค์ password_hash จากฐานข้อมูลเข้าสู่ userPasswords
            const syncedPasswords: Record<string, string> = { ...state.userPasswords };
            dbProfiles.forEach((p) => {
              if (p.password_hash) {
                syncedPasswords[p.email.toLowerCase()] = p.password_hash;
              }
            });
            nextState.userPasswords = syncedPasswords;

            // อัปเดต currentUser หากมีใน Database
            const currentInDb = dbProfiles.find(
              (p) => p.id === state.currentUser?.id || p.email.toLowerCase() === state.currentUser?.email.toLowerCase()
            );
            if (currentInDb) {
              nextState.currentUser = currentInDb;
            }
          }

          if (dbCategories && dbCategories.length > 0) {
            nextState.categories = dbCategories;
          }

          if (dbLogs !== null) {
            nextState.isDbConnected = true;
            nextState.workLogs = dbLogs;
          }

          if (dbNotifications !== null) {
            nextState.notifications = dbNotifications;
          }

          return nextState;
        });

        // กรณีกู้คืนเซสชันของ user ที่เพิ่งสร้างใหม่ใน DB (ยังไม่เจอตอน initial mock state)
        if (!get().isAuthenticated) {
          get().restoreSession();
        }
      } catch (err) {
        console.warn('[appStore] syncFromSupabase fallback to local state:', err);
      } finally {
        inflightSync = null;
      }
    })();
    return inflightSync;
  },
  userPasswords: {
    'kittisak.trainee@traintrack.app': DEMO_DEFAULT_PASSWORD_HASH,
    'somchai.frontend@traintrack.app': DEMO_DEFAULT_PASSWORD_HASH,
    'vipada.backend@traintrack.app': DEMO_DEFAULT_PASSWORD_HASH,
    'arnon.devops@traintrack.app': DEMO_DEFAULT_PASSWORD_HASH,
    'veera.lead@traintrack.app': DEMO_DEFAULT_PASSWORD_HASH,
    'admin@traintrack.app': DEMO_DEFAULT_PASSWORD_HASH,
  },

  updateUserPassword: (email: string, hashedOrPlain: string) => {
    const trimmed = email.trim().toLowerCase();
    set((state) => ({
      userPasswords: {
        ...state.userPasswords,
        [trimmed]: hashedOrPlain,
      },
    }));
  },

  changePassword: (email: string, newPassword: string) => {
    const trimmed = email.trim().toLowerCase();
    const allUsers = getAllUsers(get());
    const userExists = allUsers.some((u) => u.email.toLowerCase() === trimmed);
    if (!userExists) {
      return { success: false, message: 'ไม่พบบัญชีผู้ใช้งานที่มีอีเมลนี้ในระบบ' };
    }
    const policy = validatePasswordPolicy(newPassword);
    if (!policy.isValid) {
      return { success: false, message: policy.message };
    }

    const hashed = hashPassword(newPassword);
    set((state) => ({
      userPasswords: {
        ...state.userPasswords,
        [trimmed]: hashed,
      },
      currentUser:
        state.currentUser.email.toLowerCase() === trimmed
          ? { ...state.currentUser, password_hash: hashed, must_change_password: false }
          : state.currentUser,
      trainees: state.trainees.map((u) =>
        u.email.toLowerCase() === trimmed ? { ...u, password_hash: hashed, must_change_password: false } : u
      ),
      mentors: state.mentors.map((u) =>
        u.email.toLowerCase() === trimmed ? { ...u, password_hash: hashed, must_change_password: false } : u
      ),
      leads: state.leads.map((u) =>
        u.email.toLowerCase() === trimmed ? { ...u, password_hash: hashed, must_change_password: false } : u
      ),
      admins: state.admins.map((u) =>
        u.email.toLowerCase() === trimmed ? { ...u, password_hash: hashed, must_change_password: false } : u
      ),
    }));
    void dbUpdateProfilePassword(trimmed, hashed);

    return {
      success: true,
      message: 'เปลี่ยนรหัสผ่านสำเร็จแล้ว! สามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้ทันที',
    };
  },

  completeServerLogin: (profile: Profile) => {
    set({ currentUser: profile, isAuthenticated: true, isDbConnected: true });
    saveSessionToStorage(profile.email);
    void get().syncFromSupabase();
  },

  loginWithServer: async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (data.success && data.profile) {
        set({ currentUser: data.profile, isAuthenticated: true, isDbConnected: true });
        saveSessionToStorage(data.profile.email);
        // โหลดข้อมูล work_logs, profiles, categories, notifications แบบ background ไม่บล็อกการเข้าหน้าหลัก
        void get().syncFromSupabase();
        return true;
      }

      if (data.fallbackLocal) {
        return get().login(email, password);
      }

      return false;
    } catch {
      return get().login(email, password);
    }
  },

  login: (email: string, password?: string) => {
    const trimmed = email.trim().toLowerCase();
    // ต้องมีทั้งอีเมลและรหัสผ่าน: ไม่มีรหัสผ่านดีฟอลต์ และไม่เดา role จากคำในอีเมล
    if (!trimmed || !password) return false;

    const found = getAllUsers(get()).find(
      (u) => u.email.trim().toLowerCase() === trimmed
    );
    if (!found) return false;

    const expectedPassword = found.password_hash || get().userPasswords[trimmed];
    if (!expectedPassword || !verifyPassword(password, expectedPassword)) {
      return false;
    }

    set({ currentUser: found, isAuthenticated: true });
    saveSessionToStorage(found.email);
    return true;
  },

  logout: () => {
    clearSessionExpiryTimer();
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(SESSION_KEY);
        void fetch('/api/auth/logout', { method: 'POST' });
      } catch {}
    }
    set({ isAuthenticated: false });
  },

  restoreSession: () => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      // session รุ่นเก่าที่ยังไม่มี expiresAt ถือว่าหมดอายุแล้ว ต้องเข้าสู่ระบบใหม่
      if (!parsed || !parsed.email || typeof parsed.expiresAt !== 'number') {
        localStorage.removeItem(SESSION_KEY);
        return;
      }
      // หมดอายุเมื่อเลยเที่ยงคืนที่บันทึกไว้
      if (Date.now() >= parsed.expiresAt) {
        localStorage.removeItem(SESSION_KEY);
        set({ isAuthenticated: false });
        return;
      }
      // ยังไม่หมดอายุ ดึงข้อมูลผู้ใช้เพื่อล็อกอินต่ออัตโนมัติ
      const allUsers = getAllUsers(get());
      const found = allUsers.find(
        (u) => u.email.toLowerCase() === parsed.email.toLowerCase()
      );
      if (found) {
        set({ currentUser: found, isAuthenticated: true });
        scheduleSessionExpiry(parsed.expiresAt);
      }
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
  },
  currentUser: MOCK_USERS.trainee,
  admins: [MOCK_USERS.admin],
  mentors: MOCK_MENTORS,
  leads: INITIAL_LEADS,
  trainees: INITIAL_TRAINEES,
  workLogs: INITIAL_LOGS,
  categories: DEFAULT_CATEGORIES,
  notifications: [
    {
      id: 'notif-1',
      user_id: 'user-trainee-1',
      title: 'งานได้รับการอนุมัติแล้ว',
      body: 'งาน "ศึกษาโครงสร้าง Capacitor" ได้รับการอนุมัติขั้นสุดท้ายจากหัวหน้าพี่เลี้ยงแล้ว',
      type: 'approval',
      reference_id: 'log-1',
      is_read: false,
      created_at: new Date().toISOString()
    }
  ],

  switchRole: (role: Role, mentorId?: string) => {
    if (role === 'mentor') {
      const targetMentor = get().mentors.find(m => m.id === (mentorId || get().mentors[0]?.id)) || get().mentors[0];
      set({ currentUser: targetMentor });
    } else if (role === 'lead') {
      const firstLead = get().leads[0] || MOCK_USERS.lead;
      set({ currentUser: firstLead });
    } else if (role === 'trainee') {
      const firstTrainee = get().trainees[0] || MOCK_USERS.trainee;
      set({ currentUser: firstTrainee });
    } else {
      const target = role === 'admin' ? (get().admins[0] || MOCK_USERS.admin) : MOCK_USERS[role];
      set({ currentUser: target });
    }
  },

  selectSpecificMentor: (mentorId: string) => {
    const target = get().mentors.find(m => m.id === mentorId);
    if (target) {
      set({ currentUser: target });
    }
  },

  addTrainee: (data) => {
    const trimmedEmail = data.email.trim().toLowerCase();
    const allUsers = getAllUsers(get());
    if (allUsers.some(u => u.email.toLowerCase() === trimmedEmail)) {
      return { success: false, message: 'อีเมลนี้มีอยู่ในระบบแล้ว กรุณาใช้อีเมลอื่น' };
    }

    const defaultHash = hashPassword('123456');
    const newTrainee: Profile = {
      id: 'user-trainee-' + Date.now(),
      full_name: data.full_name.trim(),
      email: trimmedEmail,
      role: 'trainee',
      team_id: 'team-mobile-1',
      mentor_id: data.mentor_id || null,
      avatar_url: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150`,
      position: data.position?.trim() || 'นักศึกษาฝึกงาน (Intern)',
      password_hash: defaultHash,
      must_change_password: true,
      created_at: new Date().toISOString(),
    };

    set((state) => ({
      trainees: [newTrainee, ...state.trainees],
      userPasswords: {
        ...state.userPasswords,
        [trimmedEmail]: defaultHash,
      },
    }));
    void dbUpsertProfile(newTrainee);

    return { success: true, message: 'เพิ่มนักศึกษาเรียบร้อยแล้ว (รหัสผ่านเริ่มต้น: 123456 — ต้องเปลี่ยนเมื่อเข้าระบบครั้งแรก)' };
  },

  updateTrainee: (id, updates) => {
    set((state) => ({
      trainees: state.trainees.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
    void dbUpdateProfile(id, updates);
  },

  removeTrainee: (id) => {
    set((state) => ({
      trainees: state.trainees.filter((t) => t.id !== id),
    }));
    void dbDeleteProfile(id);
  },

  assignMentorToTrainee: (traineeId, mentorId) => {
    set((state) => ({
      trainees: state.trainees.map((t) => (t.id === traineeId ? { ...t, mentor_id: mentorId } : t)),
    }));
    void dbUpdateProfile(traineeId, { mentor_id: mentorId });
  },

  addMentor: (data) => {
    const trimmedEmail = data.email.trim().toLowerCase();
    const allUsers = getAllUsers(get());
    if (allUsers.some((u) => u.email.toLowerCase() === trimmedEmail)) {
      return { success: false, message: 'อีเมลนี้มีอยู่ในระบบแล้ว กรุณาใช้อีเมลอื่น' };
    }

    const defaultHash = hashPassword('123456');
    const newMentor: Profile = {
      id: 'user-mentor-' + Date.now(),
      full_name: data.full_name.trim(),
      email: trimmedEmail,
      role: 'mentor',
      team_id: 'team-mobile-1',
      mentor_id: null,
      avatar_url: data.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      position: data.position?.trim() || 'Senior Developer / Mentor',
      password_hash: defaultHash,
      must_change_password: true,
      created_at: new Date().toISOString(),
    };

    set((state) => ({
      mentors: [...state.mentors, newMentor],
      userPasswords: {
        ...state.userPasswords,
        [trimmedEmail]: defaultHash,
      },
    }));
    void dbUpsertProfile(newMentor);

    return { success: true, message: 'เพิ่มพี่เลี้ยงใหม่เรียบร้อยแล้ว (รหัสผ่านเริ่มต้น: 123456 — ต้องเปลี่ยนเมื่อเข้าระบบครั้งแรก)' };
  },

  updateMentor: (id, updates) => {
    set((state) => ({
      mentors: state.mentors.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
    void dbUpdateProfile(id, updates);
  },

  removeMentor: (id) => {
    const state = get();
    if (state.mentors.length <= 1) {
      return { success: false, message: 'ไม่สามารถลบได้ เนื่องจากต้องมีพี่เลี้ยงอย่างน้อย 1 คนในระบบ' };
    }
    if (state.currentUser.id === id) {
      return { success: false, message: 'ไม่สามารถลบพี่เลี้ยงที่กำลังเข้าสู่ระบบอยู่ในขณะนี้ได้' };
    }

    set({
      mentors: state.mentors.filter((m) => m.id !== id),
      // ปลดพี่เลี้ยงออกจากนักศึกษาที่เคยผูกไว้
      trainees: state.trainees.map((t) => (t.mentor_id === id ? { ...t, mentor_id: null } : t)),
    });
    void dbDeleteProfile(id);

    return { success: true, message: 'ลบข้อมูลพี่เลี้ยงเรียบร้อยแล้ว' };
  },

  addLead: (data) => {
    const trimmedEmail = data.email.trim().toLowerCase();
    const allUsers = getAllUsers(get());
    if (allUsers.some((u) => u.email.toLowerCase() === trimmedEmail)) {
      return { success: false, message: 'อีเมลนี้มีอยู่ในระบบแล้ว กรุณาใช้อีเมลอื่น' };
    }

    const defaultHash = hashPassword('123456');
    const newLead: Profile = {
      id: 'user-lead-' + Date.now(),
      full_name: data.full_name.trim(),
      email: trimmedEmail,
      role: 'lead',
      team_id: 'team-mobile-1',
      mentor_id: null,
      avatar_url: data.avatar_url || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      position: data.position?.trim() || 'Lead Engineer / Head of Mentors',
      password_hash: defaultHash,
      must_change_password: true,
      created_at: new Date().toISOString(),
    };

    set((state) => ({
      leads: [...state.leads, newLead],
      userPasswords: {
        ...state.userPasswords,
        [trimmedEmail]: defaultHash,
      },
    }));
    void dbUpsertProfile(newLead);

    return { success: true, message: 'เพิ่มหัวหน้าพี่เลี้ยงเรียบร้อยแล้ว (รหัสผ่านเริ่มต้น: 123456 — ต้องเปลี่ยนเมื่อเข้าระบบครั้งแรก)' };
  },

  updateLead: (id, updates) => {
    set((state) => ({
      leads: state.leads.map((l) => (l.id === id ? { ...l, ...updates } : l)),
    }));
    void dbUpdateProfile(id, updates);
  },

  removeLead: (id) => {
    const state = get();
    if (state.leads.length <= 1) {
      return { success: false, message: 'ไม่สามารถลบได้ เนื่องจากต้องมีหัวหน้าพี่เลี้ยงอย่างน้อย 1 คนในระบบ' };
    }
    if (state.currentUser.id === id) {
      return { success: false, message: 'ไม่สามารถลบหัวหน้าที่กำลังเข้าสู่ระบบอยู่ในขณะนี้ได้' };
    }

    set({
      leads: state.leads.filter((l) => l.id !== id),
    });
    void dbDeleteProfile(id);

    return { success: true, message: 'ลบหัวหน้าพี่เลี้ยงเรียบร้อยแล้ว' };
  },

  addCategory: (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    set((state) => {
      if (state.categories.includes(trimmed)) return state;
      return { categories: [...state.categories, trimmed] };
    });
    void dbAddCategory(trimmed);
  },

  removeCategory: (name: string) => {
    set((state) => ({
      categories: state.categories.filter((c) => c !== name)
    }));
    void dbRemoveCategory(name);
  },

  createWorkLog: (logData) => {
    const user = get().currentUser;
    const assignedMentor = get().mentors.find(m => m.id === logData.assigned_mentor_id) || get().mentors[0];
    const logId = 'log-' + Date.now();

    const newLog: WorkLog = {
      ...logData,
      id: logId,
      trainee_id: user.id,
      assigned_mentor_id: assignedMentor?.id || logData.assigned_mentor_id || '',
      hours_spent: logData.hours_spent && logData.hours_spent > 0 ? logData.hours_spent : 8,
      revision_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      trainee: user,
      assigned_mentor: assignedMentor,
      attachments: logData.attachments || [],
      comments: [],
      approval_actions: [
        {
          id: 'action-' + Date.now(),
          work_log_id: logId,
          actor_id: user.id,
          action: 'submit',
          from_status: 'draft',
          to_status: logData.status,
          note: null,
          created_at: new Date().toISOString(),
          actor: user
        }
      ]
    };

    const newNotif: AppNotification | null =
      logData.status === 'pending_mentor'
        ? {
            id: 'notif-' + Date.now(),
            user_id: assignedMentor.id,
            title: 'มีงานใหม่มอบหมายถึงคุณ',
            body: `${user.full_name} ได้ส่งบันทึกงาน: "${newLog.title}" เพื่อให้คุณตรวจสอบ`,
            type: 'approval',
            reference_id: newLog.id,
            is_read: false,
            created_at: new Date().toISOString(),
          }
        : null;

    // อีเมลแจ้งเตือนงานรออนุมัติเปลี่ยนไปส่งเป็นสรุปรายวันผ่าน /api/cron/daily-summary แทน
    set((state) => ({
      workLogs: [newLog, ...state.workLogs],
      notifications: newNotif ? [newNotif, ...state.notifications] : state.notifications,
    }));
    void dbCreateWorkLog(newLog);
    if (newNotif) persistNotifications([newNotif]);
  },

  updateWorkLog: (id, updates) => {
    const assignedMentor = updates.assigned_mentor_id 
      ? get().mentors.find((m) => m.id === updates.assigned_mentor_id) 
      : undefined;

    set((state) => ({
      workLogs: state.workLogs.map((log) => {
        if (log.id !== id) return log;
        const newMentor = assignedMentor !== undefined ? assignedMentor : log.assigned_mentor;
        return {
          ...log,
          ...updates,
          assigned_mentor: newMentor,
          updated_at: new Date().toISOString()
        };
      })
    }));
    void dbUpdateWorkLog(id, updates);
    if (updates.attachments !== undefined) {
      void dbSyncWorkLogAttachments(id, updates.attachments);
    }
  },

  deleteWorkLog: (id) => {
    set((state) => ({
      workLogs: state.workLogs.filter((log) => log.id !== id)
    }));
    void dbDeleteWorkLog(id);
  },

  submitWorkLog: (id) => {
    const user = get().currentUser;
    let createdAction: ApprovalAction | null = null;
    let createdNotif: AppNotification | null = null;
    set((state) => {
      const target = state.workLogs.find((l) => l.id === id);
      if (!target) return state;

      const mentorToNotify = target.assigned_mentor_id || 'user-mentor-1';

      const newAction: ApprovalAction = {
        id: 'action-' + Date.now(),
        work_log_id: id,
        actor_id: user.id,
        action: 'submit',
        from_status: target.status,
        to_status: 'pending_mentor',
        note: 'ส่งงานให้พี่เลี้ยงตรวจ',
        created_at: new Date().toISOString(),
        actor: user
      };
      createdAction = newAction;

      const newNotif: AppNotification = {
        id: 'notif-' + Date.now(),
        user_id: mentorToNotify,
        title: 'มีงานส่งตรวจใหม่',
        body: `${user.full_name} ส่งบันทึกงาน "${target.title}" เพื่อรออนุมัติ`,
        type: 'approval',
        reference_id: id,
        is_read: false,
        created_at: new Date().toISOString()
      };
      createdNotif = newNotif;

      return {
        workLogs: state.workLogs.map((log) =>
          log.id === id
            ? {
              ...log,
              status: 'pending_mentor',
              submitted_at: new Date().toISOString(),
              approval_actions: [...(log.approval_actions || []), newAction]
            }
            : log
        ),
        notifications: [newNotif, ...state.notifications]
      };
    });
    void dbUpdateWorkLog(id, { status: 'pending_mentor', submitted_at: new Date().toISOString() });
    if (createdAction) void dbAddApprovalAction(createdAction);
    if (createdNotif) persistNotifications([createdNotif]);
  },

  mentorApprove: (id, note) => {
    const user = get().currentUser;
    let createdAction: ApprovalAction | null = null;
    const createdNotifs: AppNotification[] = [];
    set((state) => {
      const target = state.workLogs.find((l) => l.id === id);
      if (!target) return state;

      const action: ApprovalAction = {
        id: 'act-' + Date.now(),
        work_log_id: id,
        actor_id: user.id,
        action: 'approve',
        from_status: 'pending_mentor',
        to_status: 'pending_lead',
        note: note || `ตรวจสอบโดย ${user.full_name} ส่งต่อให้หัวหน้าพี่เลี้ยง`,
        created_at: new Date().toISOString(),
        actor: user
      };
      createdAction = action;

      const now = new Date().toISOString();
      const leadIds = state.leads.length > 0 ? state.leads.map((l) => l.id) : ['user-lead-1'];
      const leadNotifs: AppNotification[] = leadIds.map((leadId, idx) => ({
        id: `notif-lead-${Date.now()}-${idx}`,
        user_id: leadId,
        title: 'มีงานผ่านการตรวจจากพี่เลี้ยงแล้ว',
        body: `งาน "${target.title}" ของ ${target.trainee?.full_name || 'นักศึกษา'} รอยืนยันขั้นสุดท้าย (ตรวจโดย ${user.full_name})`,
        type: 'approval',
        reference_id: id,
        is_read: false,
        created_at: now
      }));

      const notifyTrainee: AppNotification = {
        id: 'notif-trainee-' + Date.now(),
        user_id: target.trainee_id,
        title: 'พี่เลี้ยงตรวจงานเรียบร้อยแล้ว',
        body: `งาน "${target.title}" ของคุณผ่านการตรวจจาก ${user.full_name} แล้ว และส่งไปยังหัวหน้าพี่เลี้ยง`,
        type: 'approval',
        reference_id: id,
        is_read: false,
        created_at: now
      };
      createdNotifs.push(...leadNotifs, notifyTrainee);

      return {
        workLogs: state.workLogs.map((log) =>
          log.id === id
            ? {
              ...log,
              status: 'pending_lead',
              approval_actions: [...(log.approval_actions || []), action]
            }
            : log
        ),
        notifications: [...leadNotifs, notifyTrainee, ...state.notifications]
      };
    });
    void dbUpdateWorkLog(id, { status: 'pending_lead' });
    if (createdAction) void dbAddApprovalAction(createdAction);
    if (createdNotifs.length > 0) persistNotifications(createdNotifs);
  },

  mentorApproveAll: (ids) => {
    const user = get().currentUser;
    const actionsToPersist: ApprovalAction[] = [];
    const notifsToPersist: AppNotification[] = [];
    set((state) => {
      const targets = state.workLogs.filter((l) => {
        if (ids && ids.length > 0) {
          return ids.includes(l.id) && l.status === 'pending_mentor';
        }
        return l.status === 'pending_mentor';
      });

      if (targets.length === 0) return state;

      const now = new Date().toISOString();
      const newNotifications: AppNotification[] = [];
      const targetIds = new Set(targets.map((t) => t.id));

      const updatedWorkLogs = state.workLogs.map((log) => {
        if (targetIds.has(log.id)) {
          const action: ApprovalAction = {
            id: 'act-' + Math.random().toString(36).substring(2, 9),
            work_log_id: log.id,
            actor_id: user.id,
            action: 'approve',
            from_status: 'pending_mentor',
            to_status: 'pending_lead',
            note: `อนุมัติทั้งหมดโดย ${user.full_name}`,
            created_at: now,
            actor: user,
          };
          actionsToPersist.push(action);

          const notif: AppNotification = {
            id: 'notif-trainee-' + Math.random().toString(36).substring(2, 9),
            user_id: log.trainee_id,
            title: 'พี่เลี้ยงตรวจงานเรียบร้อยแล้ว',
            body: `งาน "${log.title}" ของคุณผ่านการตรวจจาก ${user.full_name} แล้ว และส่งไปยังหัวหน้าพี่เลี้ยง`,
            type: 'approval',
            reference_id: log.id,
            is_read: false,
            created_at: now,
          };
          newNotifications.push(notif);
          notifsToPersist.push(notif);

          return {
            ...log,
            status: 'pending_lead' as const,
            approval_actions: [...(log.approval_actions || []), action],
          };
        }
        return log;
      });

      // แจ้งหัวหน้าทุกคนเมื่อพี่เลี้ยงอนุมัติกลุ่มเสร็จ
      const leadIds = state.leads.length > 0 ? state.leads.map((l) => l.id) : ['user-lead-1'];
      leadIds.forEach((leadId, idx) => {
        const leadNotif: AppNotification = {
          id: `notif-lead-all-${Date.now()}-${idx}`,
          user_id: leadId,
          title: 'มีงานผ่านการตรวจจากพี่เลี้ยงแล้ว',
          body: `${user.full_name} อนุมัติงานจำนวน ${targets.length} รายการ ส่งต่อรอหัวหน้ายืนยันขั้นสุดท้าย`,
          type: 'approval',
          reference_id: targets[0]?.id ?? null,
          is_read: false,
          created_at: now,
        };
        newNotifications.push(leadNotif);
        notifsToPersist.push(leadNotif);
      });

      return {
        workLogs: updatedWorkLogs,
        notifications: [...newNotifications, ...state.notifications],
      };
    });
    actionsToPersist.forEach((act) => {
      void dbUpdateWorkLog(act.work_log_id, { status: 'pending_lead' });
      void dbAddApprovalAction(act);
    });
    if (notifsToPersist.length > 0) persistNotifications(notifsToPersist);
  },

  mentorReject: (id, note) => {
    const user = get().currentUser;
    let createdAction: ApprovalAction | null = null;
    let createdNotif: AppNotification | null = null;
    let newRevisionCount = 1;
    set((state) => {
      const target = state.workLogs.find((l) => l.id === id);
      if (!target) return state;

      newRevisionCount = (target.revision_count || 0) + 1;
      const action: ApprovalAction = {
        id: 'act-' + Date.now(),
        work_log_id: id,
        actor_id: user.id,
        action: 'request_revision',
        from_status: 'pending_mentor',
        to_status: 'revision_required',
        note: note,
        created_at: new Date().toISOString(),
        actor: user
      };
      createdAction = action;

      const notifyTrainee: AppNotification = {
        id: 'notif-reject-' + Date.now(),
        user_id: target.trainee_id,
        title: 'งานต้องได้รับการแก้ไข',
        body: `${user.full_name} ส่งงาน "${target.title}" กลับมาแก้ไข: "${note}"`,
        type: 'revision',
        reference_id: id,
        is_read: false,
        created_at: new Date().toISOString()
      };
      createdNotif = notifyTrainee;

      return {
        workLogs: state.workLogs.map((log) =>
          log.id === id
            ? {
              ...log,
              status: 'revision_required',
              revision_count: newRevisionCount,
              approval_actions: [...(log.approval_actions || []), action]
            }
            : log
        ),
        notifications: [notifyTrainee, ...state.notifications]
      };
    });
    void dbUpdateWorkLog(id, { status: 'revision_required', revision_count: newRevisionCount });
    if (createdAction) void dbAddApprovalAction(createdAction);
    if (createdNotif) persistNotifications([createdNotif]);
  },

  leadApprove: (id, note) => {
    const user = get().currentUser;
    let createdAction: ApprovalAction | null = null;
    let createdNotif: AppNotification | null = null;
    const approvedAt = new Date().toISOString();
    set((state) => {
      const target = state.workLogs.find((l) => l.id === id);
      if (!target) return state;

      const action: ApprovalAction = {
        id: 'act-' + Date.now(),
        work_log_id: id,
        actor_id: user.id,
        action: 'approve',
        from_status: 'pending_lead',
        to_status: 'approved',
        note: note || 'อนุมัติเรียบร้อย',
        created_at: approvedAt,
        actor: user
      };
      createdAction = action;

      const notifyTrainee: AppNotification = {
        id: 'notif-approved-' + Date.now(),
        user_id: target.trainee_id,
        title: 'งานได้รับการอนุมัติสำเร็จ',
        body: `หัวหน้าพี่เลี้ยงอนุมัติงาน "${target.title}" เรียบร้อยแล้ว`,
        type: 'approval',
        reference_id: id,
        is_read: false,
        created_at: approvedAt
      };
      createdNotif = notifyTrainee;

      return {
        workLogs: state.workLogs.map((log) =>
          log.id === id
            ? {
              ...log,
              status: 'approved',
              approved_at: approvedAt,
              approval_actions: [...(log.approval_actions || []), action]
            }
            : log
        ),
        notifications: [notifyTrainee, ...state.notifications]
      };
    });
    void dbUpdateWorkLog(id, { status: 'approved', approved_at: approvedAt });
    if (createdAction) void dbAddApprovalAction(createdAction);
    if (createdNotif) persistNotifications([createdNotif]);
  },

  leadApproveAll: (ids) => {
    const user = get().currentUser;
    const actionsToPersist: ApprovalAction[] = [];
    const notifsToPersist: AppNotification[] = [];
    set((state) => {
      const targets = state.workLogs.filter((l) => {
        if (ids && ids.length > 0) {
          return ids.includes(l.id) && l.status === 'pending_lead';
        }
        return l.status === 'pending_lead';
      });

      if (targets.length === 0) return state;

      const now = new Date().toISOString();
      const newNotifications: AppNotification[] = [];
      const targetIds = new Set(targets.map((t) => t.id));

      const updatedWorkLogs = state.workLogs.map((log) => {
        if (targetIds.has(log.id)) {
          const action: ApprovalAction = {
            id: 'act-' + Math.random().toString(36).substring(2, 9),
            work_log_id: log.id,
            actor_id: user.id,
            action: 'approve',
            from_status: 'pending_lead',
            to_status: 'approved',
            note: `อนุมัติขั้นสุดท้ายทั้งหมดโดย ${user.full_name}`,
            created_at: now,
            actor: user,
          };
          actionsToPersist.push(action);

          const notif: AppNotification = {
            id: 'notif-approved-' + Math.random().toString(36).substring(2, 9),
            user_id: log.trainee_id,
            title: 'งานได้รับการอนุมัติสำเร็จ',
            body: `หัวหน้าพี่เลี้ยงอนุมัติงาน "${log.title}" เรียบร้อยแล้ว`,
            type: 'approval',
            reference_id: log.id,
            is_read: false,
            created_at: now,
          };
          newNotifications.push(notif);
          notifsToPersist.push(notif);

          return {
            ...log,
            status: 'approved' as const,
            approved_at: now,
            approval_actions: [...(log.approval_actions || []), action],
          };
        }
        return log;
      });

      // แจ้งหัวหน้าทุกคนเมื่อพี่เลี้ยงอนุมัติกลุ่มเสร็จ
      const leadIds = state.leads.length > 0 ? state.leads.map((l) => l.id) : ['user-lead-1'];
      leadIds.forEach((leadId, idx) => {
        const leadNotif: AppNotification = {
          id: `notif-lead-all-${Date.now()}-${idx}`,
          user_id: leadId,
          title: 'มีงานผ่านการตรวจจากพี่เลี้ยงแล้ว',
          body: `${user.full_name} อนุมัติงานจำนวน ${targets.length} รายการ ส่งต่อรอหัวหน้ายืนยันขั้นสุดท้าย`,
          type: 'approval',
          reference_id: targets[0]?.id ?? null,
          is_read: false,
          created_at: now,
        };
        newNotifications.push(leadNotif);
        notifsToPersist.push(leadNotif);
      });

      return {
        workLogs: updatedWorkLogs,
        notifications: [...newNotifications, ...state.notifications],
      };
    });
    actionsToPersist.forEach((act) => {
      void dbUpdateWorkLog(act.work_log_id, { status: 'approved', approved_at: act.created_at });
      void dbAddApprovalAction(act);
    });
    if (notifsToPersist.length > 0) persistNotifications(notifsToPersist);
  },

  leadReject: (id, note) => {
    const user = get().currentUser;
    let createdAction: ApprovalAction | null = null;
    let createdNotif: AppNotification | null = null;
    let newRevCount = 1;
    set((state) => {
      const target = state.workLogs.find((l) => l.id === id);
      if (!target) return state;

      newRevCount = (target.revision_count || 0) + 1;
      const action: ApprovalAction = {
        id: 'act-' + Date.now(),
        work_log_id: id,
        actor_id: user.id,
        action: 'request_revision',
        from_status: 'pending_lead',
        to_status: 'revision_required',
        note: note,
        created_at: new Date().toISOString(),
        actor: user
      };
      createdAction = action;

      const notifyTrainee: AppNotification = {
        id: 'notif-lead-reject-' + Date.now(),
        user_id: target.trainee_id,
        title: 'งานต้องแก้ไขโดยหัวหน้าพี่เลี้ยง',
        body: `หัวหน้าพี่เลี้ยงแจ้งแก้ไข "${target.title}": "${note}"`,
        type: 'revision',
        reference_id: id,
        is_read: false,
        created_at: new Date().toISOString()
      };
      createdNotif = notifyTrainee;

      return {
        workLogs: state.workLogs.map((log) =>
          log.id === id
            ? {
              ...log,
              status: 'revision_required',
              revision_count: newRevCount,
              approval_actions: [...(log.approval_actions || []), action]
            }
            : log
        ),
        notifications: [notifyTrainee, ...state.notifications]
      };
    });
    void dbUpdateWorkLog(id, { status: 'revision_required', revision_count: newRevCount });
    if (createdAction) void dbAddApprovalAction(createdAction);
    if (createdNotif) persistNotifications([createdNotif]);
  },

  addComment: (logId, content) => {
    const user = get().currentUser;
    const comment: AppComment = {
      id: 'cmt-' + Date.now(),
      work_log_id: logId,
      author_id: user.id,
      content,
      is_system: false,
      created_at: new Date().toISOString(),
      author: user
    };

    set((state) => ({
      workLogs: state.workLogs.map((log) =>
        log.id === logId
          ? { ...log, comments: [...(log.comments || []), comment] }
          : log
      )
    }));
    void dbAddComment(comment);
  },

  markNotificationAsRead: (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      )
    }));
    void dbMarkNotificationAsRead(id);
  },

  markAllNotificationsAsRead: () => {
    const userId = get().currentUser?.id;
    if (!userId) return;
    const hasUnread = get().notifications.some((n) => n.user_id === userId && !n.is_read);
    if (!hasUnread) return;

    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.user_id === userId ? { ...n, is_read: true } : n
      ),
    }));
    void dbMarkAllNotificationsAsRead(userId);
  }
}));
