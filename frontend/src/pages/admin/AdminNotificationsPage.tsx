import React, { useEffect, useState } from 'react';
import { notificationService } from '../../services';
import { NotificationItem } from '../../types';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { CardSkeleton } from '../../components/ui/Skeleton';
import { EmptyState, ErrorAlert } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { Bell, CheckCircle2, Clock } from 'lucide-react';

export interface NotificationsManagerViewProps {
  hideHeaderTitle?: boolean;
}

export const NotificationsManagerView: React.FC<NotificationsManagerViewProps> = ({
  hideHeaderTitle = false,
}) => {
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const fetchNotifs = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await notificationService.getNotifications();
      setNotifications(data);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat notifikasi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      showToast('Notifikasi ditandai telah dibaca.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Gagal memperbarui notifikasi.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {!hideHeaderTitle && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#e6e1eb]">
          <div>
            <div className="eyebrow mb-1">NOTIFIKASI</div>
            <h1 className="font-display font-bold text-2xl text-[#24212b]">
              Notifikasi Sistem
            </h1>
            <p className="text-xs text-[#595562] mt-0.5">
              Pemberitahuan sanggahan nilai dan aktivitas penting sistem.
            </p>
          </div>
        </div>
      )}

      {error && <ErrorAlert message={error} onRetry={fetchNotifs} />}

      <Card hasShadow className="overflow-hidden p-0">
        {loading ? (
          <div className="p-6">
            <CardSkeleton />
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Tidak Ada Notifikasi"
              description="Belum ada notifikasi baru atau semua notifikasi telah dibaca."
              icon={<Bell className="w-8 h-8 text-[#583682]" />}
            />
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#e6e1eb]">
            {notifications
              .slice((currentPage - 1) * pageSize, currentPage * pageSize)
              .map((notif) => (
              <div
                key={notif.id}
                className={`p-6 flex items-start justify-between gap-4 transition ${
                  notif.is_read ? 'bg-white' : 'bg-[#faf9fc]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={notif.type === 'warning' ? 'warning' : 'purple'}>
                      {notif.type.toUpperCase()}
                    </Badge>
                    <span className="font-bold text-sm text-[#24212b]">{notif.title}</span>
                    {!notif.is_read && (
                      <span className="w-2 h-2 rounded-full bg-[#583682]" />
                    )}
                  </div>
                  <p className="text-xs text-[#595562] leading-relaxed max-w-2xl">{notif.message}</p>
                  <div className="flex items-center gap-1.5 text-[10px] text-gray-400 pt-1">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(notif.created_at).toLocaleString('id-ID')}</span>
                  </div>
                </div>

                {!notif.is_read && (
                  <Button
                    variant="ghost"
                    onClick={() => handleMarkAsRead(notif.id)}
                    className="text-xs min-h-[32px] px-2.5 shrink-0"
                  >
                    Tandai Dibaca
                  </Button>
                )}
              </div>
            ))}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={Math.max(1, Math.ceil(notifications.length / pageSize))}
            totalItems={notifications.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
            itemLabel="notifikasi"
          />
        </>
      )}
      </Card>
    </div>
  );
};


export const AdminNotificationsPage: React.FC = () => {
  return <NotificationsManagerView />;
};
