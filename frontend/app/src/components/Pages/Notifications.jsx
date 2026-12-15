import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, Container } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import Loader from '../Loader';
import Message from '../Message';

function Notifications() {
    const navigate = useNavigate();
    const userInfo = useMemo(() => {
        try {
            return JSON.parse(localStorage.getItem('userInfo'));
        } catch {
            return null;
        }
    }, []);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [markingAllRead, setMarkingAllRead] = useState(false);
    const [markingNotificationIds, setMarkingNotificationIds] = useState([]);

    useEffect(() => {
        if (!userInfo) {
            navigate('/login');
            return;
        }
        const config = {
            headers: { Authorization: `Bearer ${userInfo.token}` }
        };
        const loadNotifications = async () => {
            try {
                const { data } = await axios.get('/api/notifications', config);
                setNotifications(data.notifications);
            } catch (requestError) {
                setError(requestError.response?.data?.message || 'Unable to load notifications');
            } finally {
                setLoading(false);
            }
        };
        loadNotifications();

        const socket = io(
            process.env.REACT_APP_SOCKET_URL
                || process.env.REACT_APP_BACKEND_URL
                || 'http://localhost:5000',
            {
            auth: { token: userInfo.token }
            }
        );
        socket.on('notification:new', (notification) => {
            setNotifications((current) => [notification, ...current].slice(0, 50));
        });
        return () => socket.disconnect();
    }, [navigate, userInfo]);

    const markRead = async (notificationId) => {
        try {
            setMarkingNotificationIds((current) => [...current, notificationId]);
            await axios.put(
                `/api/notifications/${notificationId}/read`,
                {},
                { headers: { Authorization: `Bearer ${userInfo.token}` } }
            );
            setNotifications((current) => current.map((notification) =>
                notification._id === notificationId
                    ? { ...notification, read: true }
                    : notification
            ));
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to mark notification as read');
        } finally {
            setMarkingNotificationIds((current) => current.filter((id) => id !== notificationId));
        }
    };

    const markAllRead = async () => {
        try {
            setMarkingAllRead(true);
            await axios.put(
                '/api/notifications/read-all',
                {},
                { headers: { Authorization: `Bearer ${userInfo.token}` } }
            );
            setNotifications((current) => current.map((notification) => ({
                ...notification,
                read: true
            })));
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to mark notifications as read');
        } finally {
            setMarkingAllRead(false);
        }
    };

    const openNotification = (notification) => {
        if (notification.type === 'message') {
            navigate(`/messages`);
        } else if (notification.type === 'follow' && notification.sender?._id) {
            navigate(`/profile/${notification.sender?._id}`);
        } else if (notification.post?._id) {
            navigate('/');
        }
        if (!notification.read) markRead(notification._id);
    };

    if (loading) return <Loader />;

    return (
        <Container className="notifications-page py-4">
            <header className="notifications-header">
                <div>
                    <span className="notifications-eyebrow">YOUR ACTIVITY</span>
                    <h1>Notifications</h1>
                    <p>Stay up to date with what’s happening in your community.</p>
                </div>
                <Button
                    variant="outline-primary"
                    onClick={markAllRead}
                    disabled={markingAllRead || !notifications.some((notification) => !notification.read)}
                >
                    {markingAllRead ? 'Updating...' : 'Mark all as read'}
                </Button>
            </header>
            {error && <Message variant="danger" onClose={() => setError(null)}>{error}</Message>}
            {notifications.length === 0 ? (
                <Card className="notifications-empty-state text-center">
                    <div className="explore-empty-icon" aria-hidden="true">♡</div>
                    <h2>You’re all caught up</h2>
                    <p className="text-muted mb-0">New activity will show up here.</p>
                </Card>
            ) : (
                <div className="notification-list" aria-live="polite">
                {notifications.map((notification) => {
                    const actionText = {
                        like: 'liked your post.',
                        comment: 'commented on your post.',
                        follow: 'started following you.',
                        message: 'sent you a message.'
                    }[notification.type] || 'shared an update.';
                    const notificationIcon = {
                        like: '♥',
                        comment: '✎',
                        follow: '+',
                        message: '✉'
                    }[notification.type] || '•';
                    return (
                <Card
                    key={notification._id}
                    className={`notification-card${notification.read ? '' : ' unread'}`}
                >
                    <button
                        type="button"
                        className="notification-action"
                        onClick={() => openNotification(notification)}
                        disabled={markingNotificationIds.includes(notification._id)}
                        aria-label={`${notification.sender?.username || 'Someone'} ${actionText}`}
                    >
                        <span className={`notification-type-icon notification-type-${notification.type || 'other'}`} aria-hidden="true">
                            {notificationIcon}
                        </span>
                        <span className="notification-copy">
                            <span className="notification-message">
                                <strong>{notification.sender?.username || 'Someone'}</strong> {actionText}
                            </span>
                            <time className="notification-time" dateTime={notification.createdAt}>
                                {new Date(notification.createdAt).toLocaleString()}
                            </time>
                        </span>
                        {!notification.read && <span className="notification-unread-dot" aria-label="Unread" />}
                    </button>
                </Card>
                    );
                })}
                </div>
            )}
        </Container>
    );
}

export default Notifications;
