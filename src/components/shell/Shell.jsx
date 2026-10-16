import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Bell, FilePlus2, FileText, FolderSearch, Gavel, House, Inbox, LogOut, Moon, ScrollText, SlidersHorizontal, Sun, Users } from 'lucide-react';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../context/AuthAndRBACContext';
import { ROLE_CODE } from '../../lib/rbac';
import { relTime } from '../../data/fields';
import { Avatar, cx } from '../ui/primitives';

export function BrandBox() {
  return (
    <div className="border px-3 py-1.5 flex items-center gap-2 bg-[#F7F4EB] border-[#D8CEBE] text-[#181210] dark:bg-[#1B1311] dark:border-[#332521] dark:text-[#F4EFE6]">
      <Gavel size={15} strokeWidth={2.2} className="text-[#B5893D] dark:text-[#C89D4F] -scale-x-100" />
      <span className="font-mono font-bold text-[12px] tracking-wider whitespace-nowrap">VC &amp; ASSOCIATES // CASELOGGER</span>
    </div>
  );
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      id="theme-toggle"
      onClick={toggle}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      className="h-8 px-2.5 flex items-center gap-2 border font-mono text-[10px] tracking-[0.14em] uppercase transition-colors duration-150 bg-white border-[#E0D8C8] text-[#6E655C] hover:border-[#C59B52] hover:text-[#181210] dark:bg-[#18100E] dark:border-[#2E211D] dark:text-[#8A7E74] dark:hover:border-[#9E7B3B] dark:hover:text-[#F4EFE6]"
    >
      {theme === 'dark' ? <Sun size={14} className="text-[#C89D4F]" /> : <Moon size={14} className="text-[#B5893D]" />}
      <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  );
}

export function Header({ children }) {
  return (
    <header className="h-14 shrink-0 flex items-center px-6 border-b bg-[#FDFBF7] border-[#E6DFD1] dark:bg-[#170F0E] dark:border-[#2A1F1C] relative z-30">
      <BrandBox />
      <span className="mx-4 text-[#C9BFAF] dark:text-[#3A2B25] select-none">|</span>
      <span className="hidden md:inline font-mono uppercase text-[11px] tracking-[0.18em] text-[#6E655C] dark:text-[#8A7E74]">Rigid Text Limits Flexible Power</span>
      <div className="ml-auto flex items-center gap-2">{children}</div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="h-12 shrink-0 flex items-center justify-end px-8 border-t bg-[#FDFBF7] border-[#E6DFD1] dark:bg-[#170F0E] dark:border-[#2A1F1C]">
      <span className="font-mono uppercase text-[11px] tracking-[0.15em] text-[#6E655C] dark:text-[#8A7E74]">CASELOGGER © 2026 VC &amp; ASSOCIATES.</span>
    </footer>
  );
}

export const Gutter = () => <div aria-hidden className="w-10 shrink-0 bg-[#EAE4D7] dark:bg-[#110B0A]" />;

/** Shell for unauthenticated screens (login, sign-up). */
export function AuthShell({ children }) {
  return (
    <div className="h-full flex flex-col">
      <Header><ThemeToggle /></Header>
      <div className="flex-1 flex min-h-0">
        <Gutter />
        <main className="flex-1 overflow-y-auto bg-parchment dark:bg-espresso flex items-start justify-center px-6 py-12">{children}</main>
      </div>
      <Footer />
    </div>
  );
}

function NotificationBell() {
  const { myNotifications, markAllRead } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const unread = myNotifications.filter((n) => !n.read).length;

  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        id="notification-bell"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications (${unread} unread)`}
        className="relative h-8 w-8 flex items-center justify-center border bg-white border-[#E0D8C8] text-[#6E655C] hover:border-[#C59B52] dark:bg-[#18100E] dark:border-[#2E211D] dark:text-[#8A7E74] dark:hover:border-[#9E7B3B]"
      >
        <Bell size={15} />
        {unread > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 flex items-center justify-center bg-[#B4472F] text-white font-mono text-[9px] font-bold">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[360px] panel animate-rise">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#EFEAE1] dark:border-[#261B18]">
            <span className="lbl">Alerts Inbox</span>
            <button onClick={markAllRead} className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#B5893D] dark:text-[#C89D4F] hover:underline">Mark all read</button>
          </div>
          <ul className="max-h-[380px] overflow-y-auto divide-y divide-[#EFEAE1] dark:divide-[#261B18]">
            {myNotifications.length === 0 && <li className="px-4 py-8 text-center micro">No alerts</li>}
            {myNotifications.slice(0, 30).map((n) => (
              <li key={n.id} className={cx('px-4 py-3 flex gap-3', !n.read && 'bg-[#FBF7EE] dark:bg-[#1C1411]')}>
                <span className={cx('mt-1.5 w-2 h-2 shrink-0', n.priority === 'HIGH' ? 'bg-[#C2563D]' : 'bg-[#C59B52]')} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold">{n.title}</span>
                    {n.priority === 'HIGH' && <span className="font-mono text-[9px] tracking-[0.12em] px-1 border border-[#E2B4A6] text-[#9A3A22] dark:border-[#5A2A1F] dark:text-[#E58A6F]">HIGH</span>}
                  </div>
                  <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289] truncate">{n.body}</p>
                  <span className="micro !text-[9px]">{relTime(n.ts)}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const NAV = [
  { to: '/home', label: "What's on your Mind", icon: House, code: '00' },
  { to: '/onboard', label: 'Onboard Client', icon: FilePlus2, code: '01', perm: 'case.create' },
  { to: '/cases', label: 'Cases & Settlements', icon: FolderSearch, code: '02' },
  { to: '/docx', label: 'DOCX Previewer', icon: FileText, code: '03' },
  { to: '/users', label: 'Manage Users', icon: Users, code: '04', perm: 'users.manage' },
  { to: '/requests', label: 'Requests & Approvals', icon: Inbox, code: '05', perm: 'requests.view', badge: true },
  { to: '/audit', label: 'Audit Logger', icon: ScrollText, code: '06', perm: 'audit.view' },
  { to: '/notifications', label: 'Notification Console', icon: SlidersHorizontal, code: '07', perm: 'notifications.console' },
];

function SideNav() {
  const { can, pendingForMe, db, user } = useAuth();
  const mine = db.requests.filter((r) => r.requesterId === user.id && r.status === 'PENDING').length;
  return (
    <nav aria-label="Primary" className="w-60 shrink-0 hidden lg:flex flex-col border-r bg-[#FBF9F4] border-[#E6DFD1] dark:bg-[#160E0D] dark:border-[#261B18]">
      <div className="px-5 pt-6 pb-3 micro">Terminal Modules</div>
      <ul className="flex-1">
        {NAV.filter((n) => !n.perm || can(n.perm)).map((n) => (
          <li key={n.to}>
            <NavLink
              to={n.to}
              id={`nav-${n.to.slice(1)}`}
              className={({ isActive }) => cx(
                'group flex items-center gap-3 px-5 h-11 border-l-[3px] text-[13px] transition-colors duration-150',
                isActive
                  ? 'border-[#B5893D] bg-white text-[#181210] font-semibold dark:border-[#C89D4F] dark:bg-[#1C1311] dark:text-[#F4EFE6]'
                  : 'border-transparent text-[#5A5048] hover:bg-white/70 hover:text-[#181210] dark:text-[#8E8279] dark:hover:bg-[#1A1210] dark:hover:text-[#F4EFE6]',
              )}
            >
              <span className="font-mono text-[10px] text-[#B0A596] dark:text-[#5E534C] w-4">{n.code}</span>
              <n.icon size={15} className="text-[#B5893D] dark:text-[#C89D4F]" />
              <span className="flex-1">{n.label}</span>
              {n.badge && pendingForMe.length > 0 && <span className="font-mono text-[10px] px-1.5 bg-[#B5893D] text-white dark:bg-[#C89D4F] dark:text-[#18110F]">{pendingForMe.length}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
      {mine > 0 && (
        <div className="mx-4 mb-4 p-3 subpanel">
          <div className="micro">My submissions</div>
          <div className="text-[13px] mt-1"><span className="font-mono font-bold text-[#B5893D] dark:text-[#C89D4F]">{mine}</span> awaiting approval</div>
        </div>
      )}
      <div className="px-5 py-4 border-t border-[#E6DFD1] dark:border-[#261B18] micro flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#1F7A5A] animate-pulse" /> Enclave session live
      </div>
    </nav>
  );
}

/** Shell for authenticated screens. */
export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="h-full flex flex-col">
      <Header>
        <NotificationBell />
        <div className="hidden sm:flex items-center gap-2 h-8 pl-1 pr-3 border bg-white border-[#E0D8C8] dark:bg-[#18100E] dark:border-[#2E211D]">
          <Avatar name={user.name} size={24} />
          <span className="text-[12px] font-semibold">{user.name}</span>
          <span className="font-mono text-[9px] tracking-[0.14em] px-1.5 py-px border border-[#DFD5C3] text-[#7A5A22] dark:border-[#4A3728] dark:text-[#C89D4F]">{ROLE_CODE[user.role]}</span>
        </div>
        <ThemeToggle />
        <button
          id="logout-btn"
          onClick={() => { logout(); nav('/login'); }}
          aria-label="Sign out"
          className="h-8 w-8 flex items-center justify-center border bg-white border-[#E0D8C8] text-[#6E655C] hover:border-[#C2563D] hover:text-[#B4472F] dark:bg-[#18100E] dark:border-[#2E211D] dark:text-[#8A7E74]"
        >
          <LogOut size={14} />
        </button>
      </Header>
      <div className="flex-1 flex min-h-0">
        <Gutter />
        <SideNav />
        <main className="flex-1 overflow-y-auto bg-parchment dark:bg-espresso">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-8">{children}</div>
        </main>
      </div>
      <Footer />
    </div>
  );
}
