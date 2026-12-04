import { describe, it, expect, beforeEach } from 'vitest';
import { useAppStore, MOCK_USERS } from '@/store/appStore';

describe('Notification Bell per-role count & markAllNotificationsAsRead', () => {
  beforeEach(() => {
    useAppStore.setState({
      currentUser: MOCK_USERS.mentor,
      notifications: [
        {
          id: 'n-trainee-1',
          user_id: MOCK_USERS.trainee.id,
          title: 'แจ้งนักศึกษา',
          body: 'งานอนุมัติแล้ว',
          type: 'approval',
          reference_id: 'log-1',
          is_read: false,
          created_at: new Date().toISOString(),
        },
        {
          id: 'n-mentor-1',
          user_id: MOCK_USERS.mentor.id,
          title: 'แจ้งพี่เลี้ยง 1',
          body: 'มีงานใหม่',
          type: 'approval',
          reference_id: 'log-2',
          is_read: false,
          created_at: new Date().toISOString(),
        },
        {
          id: 'n-mentor-2',
          user_id: MOCK_USERS.mentor.id,
          title: 'แจ้งพี่เลี้ยง 2',
          body: 'มีงานส่งแก้',
          type: 'approval',
          reference_id: 'log-3',
          is_read: false,
          created_at: new Date().toISOString(),
        },
        {
          id: 'n-lead-1',
          user_id: MOCK_USERS.lead.id,
          title: 'แจ้งหัวหน้า',
          body: 'รอหัวหน้าอนุมัติ',
          type: 'approval',
          reference_id: 'log-4',
          is_read: false,
          created_at: new Date().toISOString(),
        },
      ],
    });
  });

  it('นับเฉพาะข้อความที่ยังไม่อ่านของบัญชีที่ล็อกอินอยู่ และล้างเฉพาะของบัญชีนั้นเมื่อกดดู', () => {
    const store = useAppStore.getState();
    const mentorUnreadBefore = store.notifications.filter(
      (n) => n.user_id === MOCK_USERS.mentor.id && !n.is_read
    ).length;
    expect(mentorUnreadBefore).toBe(2);

    // กดเปิดกระดิ่งของพี่เลี้ยง -> ตัวเลขของพี่เลี้ยงต้องกลายเป็น 0 แต่ของบทบาทอื่นยังไม่อ่านเหมือนเดิม
    store.markAllNotificationsAsRead();

    const after = useAppStore.getState().notifications;
    expect(after.filter((n) => n.user_id === MOCK_USERS.mentor.id && !n.is_read)).toHaveLength(0);
    expect(after.filter((n) => n.user_id === MOCK_USERS.trainee.id && !n.is_read)).toHaveLength(1);
    expect(after.filter((n) => n.user_id === MOCK_USERS.lead.id && !n.is_read)).toHaveLength(1);
  });

  it('mentorApprove ส่งแจ้งเตือนไปยังหัวหน้าจริงทั้งหมดใน store (ไม่ hardcode user-lead-1)', () => {
    const customLeadId = 'real-lead-uuid-999';
    useAppStore.setState({
      currentUser: MOCK_USERS.mentor,
      leads: [
        {
          ...MOCK_USERS.lead,
          id: customLeadId,
        },
      ],
      workLogs: [
        {
          id: 'log-test-1',
          trainee_id: MOCK_USERS.trainee.id,
          assigned_mentor_id: MOCK_USERS.mentor.id,
          work_date: '2026-12-04',
          title: 'ทดสอบส่งแจ้งเตือนหัวหน้า',
          description: 'รายละเอียด',
          hours_spent: 2,
          status: 'pending_mentor',
          category: 'Development',
          revision_count: 0,
          submitted_at: new Date().toISOString(),
          approved_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          trainee: MOCK_USERS.trainee,
        },
      ],
      notifications: [],
    });

    useAppStore.getState().mentorApprove('log-test-1');

    const notifs = useAppStore.getState().notifications;
    expect(notifs.some((n) => n.user_id === customLeadId && !n.is_read)).toBe(true);
    expect(notifs.some((n) => n.user_id === MOCK_USERS.trainee.id && !n.is_read)).toBe(true);
  });
});
