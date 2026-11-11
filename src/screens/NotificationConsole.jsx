import { useMemo, useState } from 'react';
import {
  Bell, CheckCircle2, Lock, Mail, Play, Radio, RotateCcw,
  ShieldAlert, ShieldCheck, SlidersHorizontal, Volume2, Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthAndRBACContext';
import { ROLES } from '../lib/rbac';
import { EVENT_TYPES, PRIMARY_TRIGGERS } from '../data/seed';
import { relTime } from '../data/fields';
import {
  CornerBrackets, GoldPill, LockedBadge, PageHeader, RoleBadge, StatusChip, Toggle, cx,
} from '../components/ui/primitives';
import EmailTestForm from '../components/EmailTestForm';

export default function NotificationConsole() {
  const {
    user, role, can, prefs, channelPrefs,
    setPref, setChannelPref, setAllPrefs, triggerTestNotification,
    myNotifications, markAllRead, toast,
  } = useAuth();

  const [showExtended, setShowExtended] = useState(false);

  const hasAccess = can('notifications.console');
  const isMP = role === ROLES.MP;

  const secondaryTriggers = useMemo(() => {
    const primaryKeys = new Set(PRIMARY_TRIGGERS.map((t) => t.key));
    return EVENT_TYPES.filter((e) => !primaryKeys.has(e.key));
  }, []);

  // Encrypted Access-Restricted View if visited by Associate or Senior Associate
  if (!hasAccess) {
    return (
      <div className="space-y-6">
        <PageHeader
          code="ENCLAVE TELEMETRY // NOTIFICATION DISPATCH CONSOLE"
          title="Notification Trigger Customization Console"
          subtitle="Configure real-time in-app terminal alerts, email dispatches, and priority banners."
          right={<RoleBadge role={role} />}
        />

        <div
          id="screen7-restricted-view"
          className="relative panel p-8 lg:p-10 border-l-[4px] border-l-[#B4472F] dark:border-l-[#D25A3E] overflow-hidden animate-rise"
        >
          <CornerBrackets />
          <div className="flex flex-col md:flex-row items-start gap-5">
            <div className="w-12 h-12 shrink-0 flex items-center justify-center border border-[#E2B4A6] bg-[#FCF1EC] text-[#B4472F] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]">
              <Lock size={22} />
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <LockedBadge>Encrypted Enclave Channel · Restricted</LockedBadge>
                <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#9A3A22] dark:text-[#E58A6F]">
                  ERR_403 · CLEARANCE_INSUFFICIENT
                </span>
              </div>
              <h2 className="text-[22px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6]">
                Notification Trigger Customization Restricted to Managing Partner &amp; Technical Admin
              </h2>
              <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] max-w-2xl leading-relaxed">
                Your current signatory session (<strong>{user?.name}</strong> · <strong>{role}</strong>) does not hold telemetry routing clearance. Only <strong>Managing Partner</strong> and <strong>Technical Admin</strong> roles may customize enclave notification triggers. Use the floating <strong>Dev RBAC Role Switcher</strong> to test this console.
              </p>
              <div className="subpanel p-3.5 font-mono text-[11px] text-[#7A7067] dark:text-[#8A7E74]">
                CIPHER_STATE: AES-256-GCM // TELEMETRY_MATRIX_LOCKED // REQUIRED_TIERS: [MP, ADM]
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeTriggerCount = PRIMARY_TRIGGERS.filter((t) => {
    if (t.lockedForMp && isMP) return true;
    return Boolean(prefs[t.key]);
  }).length;

  const handleChannelToggle = (trigger, channelKey, nextVal) => {
    if (trigger.lockedForMp && isMP && channelKey === 'inApp' && !nextVal) {
      toast({
        priority: 'HIGH',
        title: 'MANDATORY SECURITY POLICY LOCK',
        body: 'Document Download In-App Terminal Alerts are cryptographically locked ON for the Managing Partner.',
      });
      return;
    }
    setChannelPref(trigger.key, channelKey, nextVal);
    toast({
      title: `Channel Updated · ${trigger.code}`,
      body: `${trigger.title} [${channelKey.toUpperCase()}] ${nextVal ? 'ENABLED' : 'MUTED'}.`,
    });
  };

  const handleMasterToggle = (trigger, nextVal) => {
    if (trigger.lockedForMp && isMP && !nextVal) {
      toast({
        priority: 'HIGH',
        title: 'MANDATORY MD/MP ALERT LOCKED',
        body: 'Document Download alerts cannot be disabled for the Managing Partner.',
      });
      return;
    }
    setPref(trigger.key, nextVal);
    toast({
      title: nextVal ? 'Trigger Subscription Active' : 'Trigger Subscription Muted',
      body: `${trigger.title} ${nextVal ? 'will now dispatch live notifications to your terminal' : 'has been muted for your account'}.`,
    });
  };

  const handleSimulateTrigger = (trigger) => {
    const isEnabled = (trigger.lockedForMp && isMP) || Boolean(prefs[trigger.key]);
    triggerTestNotification(trigger.key);
    if (!isEnabled) {
      toast({
        title: 'Trigger Currently Muted',
        body: `Audit event logged for "${trigger.title}", but notification dispatch was suppressed because this trigger is toggled OFF.`,
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        code="ENCLAVE TELEMETRY // NOTIFICATION DISPATCH CONSOLE"
        title="Notification Trigger Customization Console"
        subtitle="Configure real-time event subscriptions for your signatory profile across In-App Terminal Alerts, Encrypted Email Dispatches, and Audio/Priority Banners."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadge role={role} />
            <button
              type="button"
              id="btn-enable-all-triggers"
              onClick={() => {
                setAllPrefs(true);
                toast({ title: 'All Triggers Enabled', body: 'Subscribed to all enclave telemetry channels.' });
              }}
              className="btn-gold h-9 px-3.5 text-[10px]"
            >
              Enable All Channels
            </button>
            <button
              type="button"
              id="btn-mute-optional-triggers"
              onClick={() => {
                setAllPrefs(false);
                toast({ title: 'Optional Triggers Muted', body: isMP ? 'Mandatory Document Download alert remains locked ON for Managing Partner.' : 'All optional triggers muted.' });
              }}
              className="btn-ghost h-9 px-3.5 text-[10px]"
            >
              Mute Optional
            </button>
          </div>
        }
      />

      {/* Telemetry Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
        <div className="subpanel p-4">
          <div className="micro !text-[9px]">Active Core Triggers</div>
          <div className="font-mono text-[22px] font-bold text-[#18795B] dark:text-[#4CC39A] mt-1">
            {activeTriggerCount} / {PRIMARY_TRIGGERS.length}
          </div>
          <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74] mt-0.5">Live dispatcher rules</div>
        </div>
        <div className="subpanel p-4">
          <div className="micro !text-[9px]">Mandatory MD/MP Lock</div>
          <div className="font-mono text-[15px] font-bold text-[#B5893D] dark:text-[#C89D4F] mt-1.5 flex items-center gap-1.5">
            <Lock size={14} /> DOCX EXFILTRATION
          </div>
          <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74] mt-0.5">Always alerts Managing Partner</div>
        </div>
        <div className="subpanel p-4">
          <div className="micro !text-[9px]">Unread Terminal Alerts</div>
          <div className="font-mono text-[22px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-1">
            {String(myNotifications.filter((n) => !n.read).length).padStart(2, '0')}
          </div>
          <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74] mt-0.5">In header bell inbox</div>
        </div>
        <div className="subpanel p-4">
          <div className="micro !text-[9px]">Target Recipient</div>
          <div className="font-mono text-[13px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-1.5 truncate">
            {user?.email}
          </div>
          <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74] mt-0.5">{user?.name} ({role})</div>
        </div>
      </div>

      {/* Primary 6-Trigger Interactive Channel Matrix */}
      <section className="panel overflow-hidden animate-rise">
        <div className="p-6 border-b border-[#EFEAE1] dark:border-[#261B18] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="micro flex items-center gap-2">
              <span className="w-2 h-2 bg-[#B5893D] dark:bg-[#C89D4F]" />
              LIVE TELEMETRY ROUTING MATRIX // MULTI-CHANNEL DELIVERY
            </div>
            <h2 className="text-[19px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-1">
              Primary Enclave Event Triggers
            </h2>
            <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">
              Toggling any rule below immediately updates the live notification dispatcher across document exports, case settlement updates, and governance approvals.
            </p>
          </div>
          <GoldPill>
            <Radio size={12} className="text-[#18795B] dark:text-[#4CC39A]" />
            Dispatcher Bound to {user?.name}
          </GoldPill>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6DFD1] dark:border-[#261B18] bg-[#FBF9F4] dark:bg-[#160E0D]">
                <th className="py-3.5 px-5 lbl !text-[10px]">System Event Trigger</th>
                <th className="py-3.5 px-4 lbl !text-[10px] text-center">
                  <span className="inline-flex items-center gap-1"><Bell size={11} /> IN-APP TERMINAL ALERT</span>
                </th>
                <th className="py-3.5 px-4 lbl !text-[10px] text-center">
                  <span className="inline-flex items-center gap-1"><Mail size={11} /> EMAIL DISPATCH</span>
                </th>
                <th className="py-3.5 px-4 lbl !text-[10px] text-center">
                  <span className="inline-flex items-center gap-1"><Volume2 size={11} /> AUDIO / PRIORITY BANNER</span>
                </th>
                <th className="py-3.5 px-4 lbl !text-[10px] text-center">Master Subscription</th>
                <th className="py-3.5 px-5 lbl !text-[10px] text-right">Live Dispatcher Test</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE1] dark:divide-[#261B18]">
              {PRIMARY_TRIGGERS.map((t) => {
                const isLocked = Boolean(t.lockedForMp && isMP);
                const masterOn = isLocked ? true : Boolean(prefs[t.key]);
                const ch = channelPrefs[t.key] || { inApp: masterOn, email: masterOn, audioBanner: t.priority === 'HIGH' };

                return (
                  <tr
                    key={t.key}
                    id={`trigger-row-${t.key}`}
                    className={cx(
                      'transition-colors',
                      masterOn
                        ? 'hover:bg-[#FBF9F4] dark:hover:bg-[#1C1311]'
                        : 'opacity-75 bg-[#F7F5F0]/50 dark:bg-[#120C0A]',
                    )}
                  >
                    <td className="py-4 px-5 max-w-md">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 border border-[#DFD5C3] bg-[#F7F4EC] text-[#7A5A22] dark:border-[#4A3728] dark:bg-[#1E1412] dark:text-[#C89D4F]">
                          {t.code}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#7A7067] dark:text-[#8A7E74]">
                          {t.category}
                        </span>
                        {t.priority === 'HIGH' && (
                          <span className="font-mono text-[9px] tracking-[0.12em] uppercase px-1.5 py-px border border-[#E2B4A6] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]">
                            HIGH PRIORITY
                          </span>
                        )}
                        {isLocked && <LockedBadge>Mandatory MP Alert</LockedBadge>}
                      </div>
                      <div className="text-[14px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-1.5">
                        {t.title}
                      </div>
                      <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289] mt-0.5 leading-relaxed">
                        {t.desc}
                      </p>
                    </td>

                    {/* Channel 1: IN-APP TERMINAL ALERT */}
                    <td className="py-4 px-4 text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        <Toggle
                          id={`toggle-inapp-${t.key}`}
                          checked={isLocked ? true : Boolean(ch.inApp && masterOn)}
                          disabled={isLocked}
                          label={`${t.title} In-App Terminal Alert`}
                          onChange={(val) => handleChannelToggle(t, 'inApp', val)}
                        />
                        <span className="micro !text-[9px]">
                          {isLocked ? 'LOCKED ON' : ch.inApp && masterOn ? 'ACTIVE' : 'OFF'}
                        </span>
                      </div>
                    </td>

                    {/* Channel 2: EMAIL DISPATCH */}
                    <td className="py-4 px-4 text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        <Toggle
                          id={`toggle-email-${t.key}`}
                          checked={Boolean(ch.email && masterOn)}
                          label={`${t.title} Email Dispatch`}
                          onChange={(val) => handleChannelToggle(t, 'email', val)}
                        />
                        <span className="micro !text-[9px]">
                          {ch.email && masterOn ? 'SMTP ON' : 'OFF'}
                        </span>
                      </div>
                    </td>

                    {/* Channel 3: AUDIO / PRIORITY BANNER */}
                    <td className="py-4 px-4 text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        <Toggle
                          id={`toggle-audio-${t.key}`}
                          checked={Boolean(ch.audioBanner && masterOn)}
                          label={`${t.title} Audio / Priority Banner`}
                          onChange={(val) => handleChannelToggle(t, 'audioBanner', val)}
                        />
                        <span className="micro !text-[9px]">
                          {ch.audioBanner && masterOn ? 'PRIORITY' : 'STANDARD'}
                        </span>
                      </div>
                    </td>

                    {/* Master Toggle */}
                    <td className="py-4 px-4 text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        <Toggle
                          id={`toggle-master-${t.key}`}
                          checked={masterOn}
                          disabled={isLocked}
                          label={`Master toggle for ${t.title}`}
                          onChange={(val) => handleMasterToggle(t, val)}
                        />
                        <span className={cx(
                          'font-mono text-[9px] uppercase tracking-[0.12em]',
                          masterOn ? 'text-[#18795B] dark:text-[#4CC39A] font-bold' : 'text-[#8C8177]',
                        )}>
                          {masterOn ? 'SUBSCRIBED' : 'MUTED'}
                        </span>
                      </div>
                    </td>

                    {/* Test Dispatch Button */}
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        id={`btn-test-trigger-${t.key}`}
                        onClick={() => handleSimulateTrigger(t)}
                        className="btn-ghost h-8 px-3 text-[10px]"
                      >
                        <Zap size={12} className="text-[#B5893D] dark:text-[#C89D4F]" /> Test Dispatch
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Secondary / Extended System Event Triggers */}
      <section className="panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="lbl">Extended Enclave Telemetry Subscriptions ({secondaryTriggers.length})</div>
            <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">
              Additional authentication, onboarding, and role governance triggers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowExtended((x) => !x)}
            className="btn-ghost h-8 px-3 text-[10px]"
          >
            {showExtended ? 'Hide Extended Triggers' : `Show All ${secondaryTriggers.length} Extended Triggers`}
          </button>
        </div>

        {showExtended && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {secondaryTriggers.map((e) => {
              const on = Boolean(prefs[e.key]);
              return (
                <div key={e.key} className="subpanel p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10px] text-[#B5893D] dark:text-[#C89D4F] uppercase">{e.group} · {e.key}</div>
                    <div className="text-[13px] font-semibold text-[#181210] dark:text-[#F4EFE6]">{e.label}</div>
                    <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74]">{e.desc}</div>
                  </div>
                  <Toggle
                    id={`toggle-ext-${e.key}`}
                    checked={on}
                    label={e.label}
                    onChange={(val) => setPref(e.key, val)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* FastAPI Welcome Email Dispatch Form */}
      <EmailTestForm
        initialName={user?.name || ''}
        initialEmail={user?.email || ''}
        onSuccess={({ payload }) => {
          toast({
            title: 'Welcome Email Dispatched',
            body: `FastAPI notification sent to ${payload.name} (${payload.email}).`,
          });
        }}
      />

      {/* Live Recent Dispatches Feed for Current User */}
      <section className="panel p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#EFEAE1] dark:border-[#261B18] pb-3">
          <div>
            <div className="lbl">Recent Dispatched Alerts to Your Terminal ({myNotifications.length})</div>
            <div className="micro !text-[9px] mt-0.5">Real-time verification feed for your active trigger rules</div>
          </div>
          {myNotifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={markAllRead}
              className="btn-ghost h-8 px-3 text-[10px]"
            >
              Mark All Read
            </button>
          )}
        </div>

        {myNotifications.length === 0 ? (
          <div className="py-8 text-center micro">No alerts dispatched to your terminal yet. Click &ldquo;Test Dispatch&rdquo; on any enabled row above.</div>
        ) : (
          <div className="divide-y divide-[#EFEAE1] dark:divide-[#261B18] max-h-72 overflow-y-auto">
            {myNotifications.slice(0, 12).map((n) => (
              <div key={n.id} className="py-3 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className={cx('mt-1.5 w-2 h-2 shrink-0', n.priority === 'HIGH' ? 'bg-[#B4472F]' : 'bg-[#B5893D]')} />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-bold text-[#181210] dark:text-[#F4EFE6]">{n.title}</span>
                      {n.priority === 'HIGH' && <StatusChip status="ALERTED" />}
                    </div>
                    <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">{n.body}</p>
                  </div>
                </div>
                <span className="micro !text-[9px] whitespace-nowrap">{relTime(n.ts)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
