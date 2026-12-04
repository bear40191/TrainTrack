'use client';

import React, { useState } from 'react';
import { startAuthentication } from '@simplewebauthn/browser';
import { useAppStore } from '@/store/appStore';
import { TrainTrackLogo } from '@/components/common/TrainTrackLogo';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  KeyRound,
  Fingerprint,
  X,
  Check
} from 'lucide-react';

export const LoginPage: React.FC<{ onLoginSuccess?: () => void }> = ({ onLoginSuccess }) => {
  const { loginWithServer, completeServerLogin } = useAppStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);

  // State สำหรับ Modal ลืมรหัสผ่าน (ขอรับลิงก์รีเซ็ตทางอีเมลตาม Spec 2026-11-20)
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim()) {
      setErrorMsg('กรุณากรอกอีเมล');
      return;
    }

    setIsLoading(true);
    // ตรวจรหัสผ่านฝั่ง Server (เร็วกว่า browser polyfill และไม่ต้องรอโหลดทุกตาราง)
    const ok = await loginWithServer(email, password);
    setIsLoading(false);
    if (ok) {
      if (onLoginSuccess) onLoginSuccess();
    } else {
      setErrorMsg('อีเมลหรือรหัสผ่านไม่ถูกต้อง (หากลืมรหัสผ่าน สามารถคลิก "ลืมรหัสผ่าน?" ด้านล่างเพื่อตั้งรหัสใหม่ได้)');
    }
  };

  const handlePasskeyLogin = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsPasskeyLoading(true);
    try {
      const optRes = await fetch('/api/auth/passkey/login');
      const optData = await optRes.json();
      if (!optData.success || !optData.options) {
        setErrorMsg('ไม่สามารถเริ่มการยืนยัน Passkey ได้');
        return;
      }

      const authResponse = await startAuthentication({ optionsJSON: optData.options });
      const verifyRes = await fetch('/api/auth/passkey/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response: authResponse }),
      });
      const verifyData = await verifyRes.json();
      if (verifyData.success && verifyData.profile) {
        completeServerLogin(verifyData.profile);
        if (onLoginSuccess) onLoginSuccess();
      } else {
        setErrorMsg(verifyData.message || 'ยืนยัน Passkey ไม่สำเร็จ');
      }
    } catch (err) {
      const name = (err as { name?: string })?.name;
      if (name !== 'NotAllowedError') {
        setErrorMsg('อุปกรณ์นี้ยังไม่รองรับ Passkey หรือยังไม่ได้ลงทะเบียนในหน้าโปรไฟล์');
      }
    } finally {
      setIsPasskeyLoading(false);
    }
  };

  const handleOpenForgotPassword = () => {
    setForgotEmail(email || '');
    setForgotError(null);
    setForgotSuccess(null);
    setIsForgotModalOpen(true);
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotSuccess(null);

    if (!forgotEmail.trim()) {
      setForgotError('กรุณากรอกอีเมล');
      return;
    }

    setIsForgotLoading(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      const data = await response.json();
      // ตอบกลับข้อความเดิมเสมอ ไม่ว่าอีเมลจะมีอยู่ในระบบหรือไม่
      setForgotSuccess(data.message || 'ถ้าอีเมลนี้อยู่ในระบบ เราได้ส่งลิงก์ให้แล้ว');
    } catch {
      setForgotSuccess('ถ้าอีเมลนี้อยู่ในระบบ เราได้ส่งลิงก์ให้แล้ว');
    } finally {
      setIsForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F3] flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md tt-card rounded-3xl shadow-[0_12px_40px_rgba(15,23,42,0.08)] p-6 sm:p-8 overflow-hidden animate-fade-in-up">
        
        {/* Vector Illustration matching 60-30-10 palette */}
        <div className="w-full flex items-center justify-center py-2 mb-2">
          <div className="relative w-64 h-44 sm:w-72 sm:h-48 flex items-center justify-center">
            <svg
              viewBox="0 0 320 200"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full drop-shadow-sm select-none"
            >
              {/* Background ambient bubble */}
              <circle cx="160" cy="100" r="85" fill="#F2F9F6" />
              
              {/* Floating Code Badges in Brand style */}
              <g transform="translate(68, 25)">
                <rect width="36" height="30" rx="8" fill="#2BA185" />
                <circle cx="17" cy="14" r="5" stroke="#FFFFFF" strokeWidth="2.5" />
                <line x1="21" y1="18" x2="25" y2="22" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
              </g>

              <g transform="translate(185, 20)">
                <rect width="52" height="32" rx="8" fill="#19705F" />
                <text x="14" y="22" fill="#6FD098" fontSize="16" fontWeight="bold" fontFamily="monospace">
                  &lt;/&gt;
                </text>
              </g>

              <g transform="translate(235, 75)">
                <rect width="32" height="28" rx="8" fill="#2BA185" />
                <text x="10" y="20" fill="#FFFFFF" fontSize="15" fontWeight="bold" fontFamily="monospace">
                  {'{ }'}
                </text>
              </g>

              {/* Background Monitor / Window */}
              <rect x="95" y="45" width="80" height="55" rx="6" fill="#19705F" />
              <rect x="100" y="52" width="70" height="42" rx="4" fill="#0E3E35" />
              <rect x="106" y="58" width="22" height="3" rx="1.5" fill="#6FD098" />
              <rect x="132" y="58" width="16" height="3" rx="1.5" fill="#2BA185" />
              <rect x="106" y="65" width="40" height="3" rx="1.5" fill="#C2EAD6" />
              <rect x="112" y="72" width="30" height="3" rx="1.5" fill="#6FD098" />
              <rect x="112" y="79" width="45" height="3" rx="1.5" fill="#9BDEC0" />
              <rect x="106" y="86" width="20" height="3" rx="1.5" fill="#2BA185" />

              {/* Plant on right */}
              <g transform="translate(245, 120)">
                <path d="M5 25 C0 10, -5 0, -10 -10 C5 0, 15 10, 10 25 Z" fill="#19705F" />
                <path d="M12 25 C15 12, 22 2, 30 -5 C22 8, 18 18, 14 25 Z" fill="#2BA185" />
                <path d="M8 25 C10 15, 8 5, 5 -12 C12 -2, 16 12, 10 25 Z" fill="#6FD098" />
                <rect x="2" y="25" width="18" height="15" rx="3" fill="#145C4E" />
              </g>

              {/* Desk */}
              <rect x="55" y="140" width="210" height="6" rx="3" fill="#19705F" />
              <rect x="75" y="146" width="6" height="30" rx="2" fill="#145C4E" />
              <rect x="238" y="146" width="6" height="30" rx="2" fill="#145C4E" />

              {/* Laptop on desk */}
              <path d="M115 140 L125 105 L165 105 L175 140 Z" fill="#E2F4EB" />
              <rect x="127" y="108" width="36" height="26" rx="2" fill="#19705F" />
              <rect x="110" y="138" width="70" height="4" rx="2" fill="#9BDEC0" />

              {/* Chair Back */}
              <rect x="215" y="105" width="8" height="42" rx="4" fill="#6FD098" />
              <rect x="195" y="140" width="30" height="6" rx="3" fill="#6FD098" />
              <rect x="207" y="146" width="5" height="25" rx="2" fill="#2BA185" />

              {/* Person Working */}
              <circle cx="205" cy="88" r="14" fill="#FDBA74" />
              <path d="M193 84 C193 72, 216 72, 218 80 C210 82, 204 88, 193 84 Z" fill="#19705F" />
              <path d="M190 102 C190 102, 175 120, 168 130 L180 134 L192 118 L196 140 L218 140 L216 102 Z" fill="#2BA185" />
              <path d="M188 106 L158 126 L148 135 L158 137 L174 126 Z" fill="#FDBA74" />
              <path d="M194 140 L188 175 L160 175 L175 140 Z" fill="#19705F" />
              <path d="M206 140 L208 175 L192 175 L196 140 Z" fill="#145C4E" />
              <ellipse cx="166" cy="177" rx="12" ry="4" fill="#0E3E35" />
              <ellipse cx="202" cy="177" rx="10" ry="4" fill="#0E3E35" />
              
              {/* Floor line */}
              <line x1="40" y1="180" x2="280" y2="180" stroke="#C2EAD6" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Title matching user reference */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center gap-2.5 mb-1.5">
            <TrainTrackLogo variant="app-icon" size={34} />
            <div className="flex items-center gap-2">
              <TrainTrackLogo variant="wordmark" size={26} />
              <span className="text-slate-300 font-light text-2xl">|</span>
              <span className="text-2xl font-black text-slate-800">Login</span>
            </div>
          </div>
          <p className="text-xs text-slate-500 font-medium">
            ระบบติดตาม & อนุมัติการฝึกงาน (Hybrid Application)
          </p>
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-800 animate-fadeIn">
            <Check className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2.5 text-xs text-rose-700 animate-fadeIn">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-bold text-slate-700 mb-1.5">
              อีเมลผู้ใช้งาน
            </label>
            <div className="relative">
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full min-h-[46px] pl-11 pr-4 py-2.5 bg-[#F8F9F7] focus:bg-white border border-[#D8DDD7] hover:border-slate-400 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#19705F]/20 focus:border-[#19705F] transition"
              />
              <Mail className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-xs font-bold text-slate-700">
                รหัสผ่าน
              </label>
              <button
                type="button"
                onClick={handleOpenForgotPassword}
                className="text-xs font-bold text-[#19705F] hover:text-[#145C4E] hover:underline transition cursor-pointer"
              >
                ลืมรหัสผ่าน?
              </button>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่านของคุณ"
                required
                className="w-full min-h-[46px] pl-11 pr-11 py-2.5 bg-[#F8F9F7] focus:bg-white border border-[#D8DDD7] hover:border-slate-400 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#19705F]/20 focus:border-[#19705F] transition"
              />
              <Lock className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                title={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
              </button>
            </div>
          </div>

          {/* Login Button in 30% Secondary Dark Pine */}
          <div className="pt-1 space-y-2.5">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full min-h-[46px] py-3 px-4 bg-[#19705F] hover:bg-[#145C4E] active:scale-[0.99] text-white font-bold rounded-xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>เข้าสู่ระบบ</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePasskeyLogin}
              disabled={isPasskeyLoading || isLoading}
              className="w-full min-h-[44px] py-2.5 px-4 bg-white hover:bg-[#F0F9F4] active:scale-[0.99] text-[#145C4E] font-bold rounded-xl border border-[#C6E6D6] hover:border-[#19705F]/50 shadow-sm transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-60 cursor-pointer"
            >
              {isPasskeyLoading ? (
                <div className="w-4 h-4 border-2 border-[#19705F]/30 border-t-[#19705F] rounded-full animate-spin" />
              ) : (
                <>
                  <Fingerprint className="w-4 h-4" />
                  <span>เข้าสู่ระบบด้วย Passkey / สแกนนิ้ว</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Bottom Attribution */}
        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-500">
            TrainTrack • ระบบบริหารจัดการและติดตามการฝึกงาน
          </p>
        </div>

      </div>

      {/* Forgot Password Modal (ระบบลืมรหัสผ่าน) */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div
            className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h3 className="text-base font-black text-slate-900">ลืมรหัสผ่าน?</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              กรอกอีเมลบัญชีของคุณเพื่อรับลิงก์สำหรับตั้งรหัสผ่านใหม่ทางอีเมล
            </p>

            {forgotSuccess ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-emerald-900">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{forgotSuccess}</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 leading-relaxed">
                    กรุณาเปิดอีเมลของคุณและคลิกลิงก์เพื่อตั้งรหัสผ่านใหม่บนเบราว์เซอร์ (ลิงก์มีอายุ 30 นาที และใช้ได้เพียงครั้งเดียว)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-3.5">
                {forgotError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-700">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    อีเมลบัญชีของคุณ
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="กรอกอีเมลของคุณ เช่น name@example.com"
                    required
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between gap-2">
                  <a
                    href="/forgot-password"
                    className="text-[11px] text-slate-400 hover:text-emerald-700 font-medium transition"
                  >
                    เปิดหน้าเต็ม →
                  </a>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsForgotModalOpen(false)}
                      className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={isForgotLoading}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                    >
                      {isForgotLoading ? 'กำลังส่งข้อมูล...' : 'ส่งลิงก์รีเซ็ตรหัสผ่าน'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
