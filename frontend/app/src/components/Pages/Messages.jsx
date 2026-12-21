import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, Col, Container, Form, Image, InputGroup, Row } from 'react-bootstrap';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import Loader from '../Loader';
import Message from '../Message';

function Messages() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const userInfo = useMemo(() => {
        try {
            return JSON.parse(localStorage.getItem('userInfo'));
        } catch {
            return null;
        }
    }, []);
    const config = useMemo(() => userInfo ? ({
        headers: { Authorization: `Bearer ${userInfo.token}` }
    }) : null, [userInfo]);
    const socketUrl = process.env.REACT_APP_SOCKET_URL
        || process.env.REACT_APP_BACKEND_URL
        || 'http://localhost:5000';

    const [conversations, setConversations] = useState([]);
    const [activeConversation, setActiveConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [draft, setDraft] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [missingUser, setMissingUser] = useState(false);
    const [typing, setTyping] = useState(false);
    const [onlineUsers, setOnlineUsers] = useState({});
    const socketRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const activeConversationRef = useRef(null);

    const getOtherParticipant = (conversation) =>
        conversation?.participants?.find(
            (participant) => participant?._id && participant._id !== userInfo?._id
        ) || null;

    const hasMissingParticipant = (conversation) =>
        Boolean(
            conversation &&
            (
                !Array.isArray(conversation.participants) ||
                conversation.participants.length < 2 ||
                conversation.participants.some((participant) => !participant) ||
                !getOtherParticipant(conversation)
            )
        );

    const loadConversations = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const { data } = await axios.get('/api/messages/conversations', config);
            setConversations(data);

            const requestedUserId = searchParams.get('user');
            if (requestedUserId) {
                setMissingUser(false);
                const { data: conversation } = await axios.post(
                    `/api/messages/conversations/${requestedUserId}`,
                    {},
                    config
                );
                setActiveConversation(conversation);
            } else if (data.length > 0) {
                setActiveConversation((current) => current || data[0]);
            }
        } catch (requestError) {
            if (
                requestError.response?.status === 404 &&
                searchParams.get('user')
            ) {
                setMissingUser(true);
            }
            setError(requestError.response?.data?.message || 'Unable to load conversations');
        } finally {
            setLoading(false);
        }
    }, [config, searchParams]);

    useEffect(() => {
        if (!userInfo) {
            navigate('/login');
            return undefined;
        }
        const socket = io(socketUrl, {
            auth: { token: userInfo.token }
        });
        socketRef.current = socket;

        socket.on('presence:update', ({ userId, online }) => {
            setOnlineUsers((current) => ({ ...current, [userId]: online }));
        });
        socket.on('message:new', (message) => {
            setMessages((current) => {
                if (
                    activeConversationRef.current &&
                    message.conversation === activeConversationRef.current._id
                ) {
                    return [...current, message];
                }
                return current;
            });
            loadConversations();
        });
        socket.on('typing', ({ conversationId, typing: isTyping }) => {
            const currentConversation = activeConversationRef.current;
            if (currentConversation && conversationId === currentConversation._id) {
                setTyping(isTyping);
            }
        });
        socket.on('message:error', ({ message }) => setError(message));

        return () => socket.disconnect();
    }, [socketUrl, userInfo, navigate, loadConversations]);

    useEffect(() => {
        loadConversations();
    }, [loadConversations]);

    useEffect(() => {
        activeConversationRef.current = activeConversation;
        if (!activeConversation) {
            setMessages([]);
            return;
        }
        const participants = activeConversation.participants;
        const participantIsMissing =
            !Array.isArray(participants) ||
            participants.length < 2 ||
            participants.some((participant) => !participant) ||
            !participants.some(
                (participant) => participant?._id && participant._id !== userInfo?._id
            );
        if (participantIsMissing) {
            setMessages([]);
            setMissingUser(true);
            return;
        }
        setMissingUser(false);

        const loadMessages = async () => {
            try {
                setLoading(true);
                setError(null);
                const [{ data: history }] = await Promise.all([
                    axios.get(
                        `/api/messages/conversations/${activeConversation._id}/messages`,
                        config
                    )
                ]);
                setMessages(history);
                await axios.put(
                    `/api/messages/conversations/${activeConversation._id}/read`,
                    {},
                    config
                );
            } catch (requestError) {
                setError(requestError.response?.data?.message || 'Unable to load messages');
            } finally {
                setLoading(false);
            }
        };
        loadMessages();
    }, [activeConversation, config, userInfo?._id]);

    const sendMessage = (event) => {
        event.preventDefault();
        const content = draft.trim();
        if (!content || !activeConversation) {
            return;
        }
        socketRef.current?.emit('message:send', {
            conversationId: activeConversation._id,
            content
        });
        setDraft('');
        socketRef.current?.emit('stop_typing', {
            conversationId: activeConversation._id,
            recipientId: getOtherParticipant(activeConversation)?._id
        });
    };

    const handleDraftChange = (event) => {
        setDraft(event.target.value);
        const recipient = activeConversation ? getOtherParticipant(activeConversation) : null;
        if (!recipient) return;

        socketRef.current?.emit('typing', {
            conversationId: activeConversation._id,
            recipientId: recipient._id
        });
        if (typingTimeoutRef.current) {
            window.clearTimeout(typingTimeoutRef.current);
        }
        typingTimeoutRef.current = window.setTimeout(() => {
            socketRef.current?.emit('stop_typing', {
                conversationId: activeConversation._id,
                recipientId: recipient._id
            });
        }, 900);
    };

    if (loading && conversations.length === 0) {
        return <Loader />;
    }

    const otherParticipant = activeConversation
        ? getOtherParticipant(activeConversation)
        : null;

    if (missingUser || (activeConversation && hasMissingParticipant(activeConversation))) {
        return (
            <Container className="chat-page py-5">
                <Card className="deleted-user-state mx-auto text-center">
                    <div className="deleted-user-icon" aria-hidden="true">!</div>
                    <h1>Oops! User Not Exists</h1>
                    <p className="text-muted">
                        This conversation belongs to a user account that is no longer available.
                    </p>
                    <div>
                        <Button
                            variant="primary"
                            onClick={() => {
                                setMissingUser(false);
                                setActiveConversation(null);
                                setError(null);
                                navigate('/messages', { replace: true });
                            }}
                        >
                            Go back to messages
                        </Button>
                    </div>
                </Card>
            </Container>
        );
    }

    return (
        <Container fluid className="chat-page py-4">
            <div className="chat-page-heading">
                <div>
                    <span className="chat-page-eyebrow">YOUR CONVERSATIONS</span>
                    <h1>Messages</h1>
                    <p>Keep in touch with your community.</p>
                </div>
                <Button variant="outline-primary" onClick={() => navigate('/explore')}>
                    Find people
                </Button>
            </div>
            {error && <Message variant="danger" onClose={() => setError(null)}>{error}</Message>}
            <Row className="chat-layout g-0">
                <Col lg={3} className="conversation-list">
                    <div className="conversation-list-heading">
                        <h2>Inbox</h2>
                        <span>{conversations.length}</span>
                    </div>
                    {conversations.length === 0 ? (
                        <div className="conversation-list-empty">
                            <p>No conversations yet.</p>
                            <Button variant="link" onClick={() => navigate('/explore')}>Explore people</Button>
                        </div>
                    ) : conversations.map((conversation) => {
                        const participant = getOtherParticipant(conversation);
                        const participantMissing = hasMissingParticipant(conversation);
                        return (
                            <button
                                type="button"
                                className={`conversation-item ${activeConversation?._id === conversation._id ? 'active' : ''}`}
                                key={conversation._id}
                                onClick={() => setActiveConversation(conversation)}
                            >
                                {participant?.profilePicture ? (
                                    <Image src={participant.profilePicture} roundedCircle className="conversation-avatar" alt="" />
                                ) : (
                                    <span className="conversation-avatar conversation-avatar-placeholder">
                                        {participant?.username?.charAt(0)?.toUpperCase() || '?'}
                                    </span>
                                )}
                                <span className="conversation-item-content">
                                    <span className="conversation-item-topline">
                                        <strong>{participant?.username || (participantMissing ? 'User not exists' : 'User')}</strong>
                                        <span className={onlineUsers[participant?._id] ? 'conversation-presence online' : 'conversation-presence'}>
                                            {onlineUsers[participant?._id] ? 'Online' : 'Offline'}
                                        </span>
                                    </span>
                                    <small>{conversation.latestMessage?.content || 'Start a conversation'}</small>
                                </span>
                            </button>
                        );
                    })}
                </Col>
                <Col lg={9} className="chat-window">
                    {activeConversation ? (
                        <>
                            <div className="chat-header">
                                <div className="chat-contact">
                                    {otherParticipant?.profilePicture ? (
                                        <Image src={otherParticipant.profilePicture} roundedCircle className="chat-contact-avatar" alt="" />
                                    ) : (
                                        <span className="chat-contact-avatar conversation-avatar-placeholder">
                                            {otherParticipant?.username?.charAt(0)?.toUpperCase() || '?'}
                                        </span>
                                    )}
                                    <div>
                                        <strong>{otherParticipant?.username || 'User'}</strong>
                                        <span className={onlineUsers[otherParticipant?._id] ? 'chat-contact-status online' : 'chat-contact-status'}>
                                            {onlineUsers[otherParticipant?._id] ? 'Online' : 'Offline'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="message-history" aria-live="polite">
                                {loading ? <Loader /> : messages.length === 0 ? (
                                    <div className="chat-empty-history">
                                        <span aria-hidden="true">✉</span>
                                        <h2>Start the conversation</h2>
                                        <p>Send a message to {otherParticipant?.username || 'this person'}.</p>
                                    </div>
                                ) : messages.map((message) => {
                                    const senderId = message.sender?._id || message.sender;
                                    const isSent = senderId?.toString() === userInfo._id?.toString();
                                    return (
                                        <div
                                            className={`chat-message ${isSent ? 'sent' : 'received'}`}
                                            key={message._id}
                                        >
                                            {!message.sender && <strong className="chat-deleted-sender">Deleted user</strong>}
                                            <div className="chat-message-content">{message.content}</div>
                                            <small>
                                                {new Date(message.createdAt).toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                                {isSent && <span> · {message.readAt ? 'Read' : 'Sent'}</span>}
                                            </small>
                                        </div>
                                    );
                                })}
                                {typing && <div className="typing-indicator"><span />Typing...</div>}
                            </div>
                            <Form className="chat-composer" onSubmit={sendMessage}>
                                <InputGroup>
                                    <Form.Control
                                        value={draft}
                                        maxLength={2000}
                                        placeholder="Write a message..."
                                        aria-label="Write a message"
                                        onChange={handleDraftChange}
                                    />
                                    <Button type="submit" variant="primary" disabled={!draft.trim()}>
                                        Send
                                    </Button>
                                </InputGroup>
                            </Form>
                        </>
                    ) : (
                        <div className="chat-empty">
                            <span className="chat-empty-icon" aria-hidden="true">✉</span>
                            <h2>Your messages</h2>
                            <p className="text-muted">Select a conversation to read and reply.</p>
                            <Button variant="outline-primary" onClick={() => navigate('/explore')}>Find people</Button>
                        </div>
                    )}
                </Col>
            </Row>
        </Container>
    );
}

export default Messages;
