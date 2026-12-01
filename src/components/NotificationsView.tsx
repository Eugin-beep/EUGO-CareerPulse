import { useState } from 'react';
import {
  Bell,
  Briefcase,
  CalendarClock,
  Check,
  CheckCheck,
  GraduationCap,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCareerPulse } from '../context/CareerPulseContext';
import type { NotificationType, Opportunity } from '../types/career';

type NotificationsViewProps = {
  onOpenOpportunity: (opp: Opportunity) => void;
};

export default function NotificationsView({ onOpenOpportunity }: NotificationsViewProps) {
  const {
    user,
    notifications,
    opportunities,
    unreadCount,
    signInWithGoogle,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
  } = useCareerPulse();

  const [typeFilter, setTypeFilter] = useState<'all' | NotificationType>('all');

  if (!user) {
    return (
      <div className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-10 text-center max-w-2xl mx-auto">
        <Bell className="w-10 h-10 text-[#336443] dark:text-[#85AB8B] mx-auto mb-3" />
        <h2 className="text-2xl font-semibold">Notification Center</h2>
        <p className="mt-2 text-sm text-[#4b5b47] dark:text-[#a6b8a3]">
          Sign in with Google to receive real-time alerts for new matching jobs, upcoming deadlines, application status updates, and newly posted internships.
        </p>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="mt-6 bg-[#1f2a1d] dark:bg-[#336443] text-white text-sm font-semibold px-6 py-3 rounded-full hover:opacity-90 transition-opacity cursor-pointer"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  const filtered =
    typeFilter === 'all'
      ? notifications
      : notifications.filter((n) => n.type === typeFilter);

  const iconForType = (type: NotificationType) => {
    switch (type) {
      case 'match':
        return <Sparkles className="w-4 h-4 text-[#336443] dark:text-[#85AB8B]" />;
      case 'deadline':
        return <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case 'internship':
        return <GraduationCap className="w-4 h-4 text-[#336443] dark:text-[#85AB8B]" />;
      case 'status':
      default:
        return <Briefcase className="w-4 h-4 text-[#336443] dark:text-[#85AB8B]" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B]">
            Real-Time Alerts
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-0.5">
            Notification Center
          </h1>
          <p className="text-sm text-[#4b5b47] dark:text-[#a6b8a3] mt-1 tabular-nums">
            {unreadCount} unread {unreadCount === 1 ? 'alert' : 'alerts'} across matches, deadlines, internships, and tracker updates.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => void markAllNotificationsRead()}
            className="inline-flex items-center gap-1.5 bg-white dark:bg-[#192318] border border-[#1f2a1d]/15 dark:border-white/15 px-4 py-2 rounded-full text-xs font-semibold hover:bg-[#e6f0e4] dark:hover:bg-white/10 transition-colors self-start cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-[#336443] dark:text-[#85AB8B]" />
            Mark All Read
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'all', label: 'All Alerts' },
            { id: 'match', label: 'Matching Jobs' },
            { id: 'deadline', label: 'Deadlines' },
            { id: 'internship', label: 'New Internships' },
            { id: 'status', label: 'Application Updates' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTypeFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
              typeFilter === tab.id
                ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                : 'bg-white dark:bg-[#192318] text-[#4b5b47] dark:text-[#a6b8a3]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white/85 dark:bg-[#192318]/85 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-12 text-center">
          <Bell className="w-8 h-8 text-[#85AB8B] mx-auto mb-3" />
          <h3 className="text-lg font-semibold">You are all caught up</h3>
          <p className="mt-1 text-sm text-[#4b5b47] dark:text-[#a6b8a3]">
            New matching jobs, deadline reminders, and application updates will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((notif) => {
            const linkedOpp = opportunities.find((o) => o.id === notif.relatedOpportunityId);
            return (
              <div
                key={notif.id}
                className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  notif.isRead
                    ? 'bg-white/60 dark:bg-[#192318]/50 border-[#1f2a1d]/10 dark:border-white/10'
                    : 'bg-white dark:bg-[#192318] border-[#336443]/35 dark:border-[#85AB8B]/40 shadow-xs'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#f4f7f3] dark:bg-white/5 flex items-center justify-center shrink-0 mt-0.5">
                    {iconForType(notif.type)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">{notif.title}</h3>
                      {!notif.isRead && (
                        <span className="text-[11px] font-semibold text-[#336443] dark:text-[#85AB8B]">
                          · New
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#4b5b47] dark:text-[#a6b8a3] leading-relaxed">
                      {notif.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {linkedOpp && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!notif.isRead) void markNotificationRead(notif.id);
                        onOpenOpportunity(linkedOpp);
                      }}
                      className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B] hover:underline px-2.5 py-1.5 cursor-pointer"
                    >
                      View Opportunity
                    </button>
                  )}
                  {!notif.isRead && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(notif.id)}
                      aria-label="Mark read"
                      className="p-2 rounded-full border border-[#1f2a1d]/15 dark:border-white/15 hover:bg-[#e6f0e4] dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void deleteNotification(notif.id)}
                    aria-label="Dismiss notification"
                    className="p-2 rounded-full text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
