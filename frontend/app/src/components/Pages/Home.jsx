import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, Col, Container, Dropdown, Form, Image, Modal, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Loader from '../Loader';
import Message from '../Message';

function Home() {
    const navigate = useNavigate();
    const [posts, setPosts] = useState([]);
    const [content, setContent] = useState('');
    const [image, setImage] = useState(null);
    const [editingPost, setEditingPost] = useState(null);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [commentDrafts, setCommentDrafts] = useState({});
    const [imagePreview, setImagePreview] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [deletePostId, setDeletePostId] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [expandedComments, setExpandedComments] = useState({});
    const fileInputRef = useRef(null);

    const userInfo = useMemo(() => {
        try {
            return JSON.parse(localStorage.getItem('userInfo'));
        } catch {
            return null;
        }
    }, []);

    const config = useMemo(() => userInfo ? {
        headers: { Authorization: `Bearer ${userInfo.token}` }
    } : null, [userInfo]);

    useEffect(() => {
        if (!image) {
            setImagePreview(null);
            return undefined;
        }
        const previewUrl = URL.createObjectURL(image);
        setImagePreview(previewUrl);
        return () => URL.revokeObjectURL(previewUrl);
    }, [image]);

    const loadPosts = useCallback(async (requestedPage = 1) => {
        if (!config) {
            navigate('/login');
            return;
        }
        try {
            setLoading(true);
            setError(null);
            const { data } = await axios.get(`/api/posts?page=${requestedPage}&limit=10`, config);
            setPosts((current) => requestedPage === 1 ? data.posts : [...current, ...data.posts]);
            setPage(data.page);
            setPages(data.pages);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to load posts');
        } finally {
            setLoading(false);
        }
    }, [config, navigate]);

    useEffect(() => {
        loadPosts(1);
    }, [loadPosts]);

    const resetForm = () => {
        setContent('');
        setImage(null);
        setEditingPost(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const submitPost = async (event) => {
        event.preventDefault();
        if (!content.trim() && !image) {
            setError('Add text or choose an image before posting.');
            return;
        }

        try {
            setSubmitting(true);
            setError(null);
            setMessage(null);
            const formData = new FormData();
            formData.append('content', content);
            if (image) {
                formData.append('image', image);
            }
            const uploadConfig = {
                headers: {
                    Authorization: `Bearer ${userInfo.token}`,
                    'Content-Type': 'multipart/form-data'
                }
            };

            if (editingPost) {
                await axios.put(`/api/posts/${editingPost._id}`, formData, uploadConfig);
                setMessage('Post updated successfully.');
            } else {
                await axios.post('/api/posts', formData, uploadConfig);
                setMessage('Post created successfully.');
            }
            resetForm();
            await loadPosts(1);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to save the post');
        } finally {
            setSubmitting(false);
        }
    };

    const startEditing = (post) => {
        setEditingPost(post);
        setContent(post.content || '');
        setImage(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const deletePost = async () => {
        if (!deletePostId) return;
        try {
            setDeleting(true);
            setError(null);
            await axios.delete(`/api/posts/${deletePostId}`, config);
            setPosts((current) => current.filter((post) => post._id !== deletePostId));
            setMessage('Post deleted successfully.');
            setDeletePostId(null);
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to delete the post');
        } finally {
            setDeleting(false);
        }
    };

    const toggleLike = async (postId) => {
        try {
            const { data } = await axios.post(`/api/posts/${postId}/like`, {}, config);
            setPosts((current) => current.map((post) => {
                if (post._id !== postId) return post;
                const likes = post.likes || [];
                const updatedLikes = data.liked
                    ? [...likes, userInfo._id]
                    : likes.filter((id) => id.toString() !== userInfo._id);
                return { ...post, likes: updatedLikes };
            }));
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to update the like');
        }
    };

    const addComment = async (event, postId) => {
        event.preventDefault();
        const content = (commentDrafts[postId] || '').trim();
        if (!content) {
            setError('Comment content is required.');
            return;
        }

        try {
            setError(null);
            const { data } = await axios.post(
                `/api/posts/${postId}/comments`,
                { content },
                config
            );
            setPosts((current) => current.map((post) =>
                post._id === postId
                    ? { ...post, comments: [...(post.comments || []), data] }
                    : post
            ));
            setCommentDrafts((current) => ({ ...current, [postId]: '' }));
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to add the comment');
        }
    };

    const deleteComment = async (postId, commentId) => {
        if (!window.confirm('Delete this comment?')) {
            return;
        }
        try {
            await axios.delete(`/api/posts/${postId}/comments/${commentId}`, config);
            setPosts((current) => current.map((post) =>
                post._id === postId
                    ? {
                        ...post,
                        comments: (post.comments || []).filter(
                            (comment) => comment._id !== commentId
                        )
                    }
                    : post
            ));
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to delete the comment');
        }
    };

    if (!userInfo) {
        return null;
    }

    return (
        <Container fluid className="home-feed py-4">
            <Row className="g-4 align-items-start">
                <Col lg={3} xl={3} className="home-sidebar">
                    <Card className="sidebar-profile-card">
                        <Card.Body>
                            <div className="sidebar-profile-cover" />
                            <div className="sidebar-profile-content">
                                {userInfo.profilePicture ? (
                                    <Image
                                        src={userInfo.profilePicture}
                                        roundedCircle
                                        className="sidebar-profile-avatar"
                                        alt={`${userInfo.username} profile`}
                                    />
                                ) : (
                                    <div className="sidebar-profile-avatar avatar-placeholder">
                                        {userInfo.username?.charAt(0)?.toUpperCase() || 'U'}
                                    </div>
                                )}
                                <h5 className="mt-3 mb-1">{userInfo.username}</h5>
                                <p className="text-muted small mb-3">{userInfo.email}</p>
                                <Button
                                    variant="outline-primary"
                                    size="sm"
                                    className="w-100"
                                    onClick={() => navigate('/profile')}
                                >
                                    View your profile
                                </Button>
                            </div>
                        </Card.Body>
                    </Card>

                    <Card className="sidebar-navigation-card mt-3">
                        <Card.Body className="p-2">
                            <Button variant="light" className="feed-sidebar-link active" onClick={() => navigate('/')}>
                                <span aria-hidden="true">⌂</span> Home
                            </Button>
                            <Button variant="light" className="feed-sidebar-link" onClick={() => navigate('/explore')}>
                                <span aria-hidden="true">◎</span> Explore
                            </Button>
                            <Button variant="light" className="feed-sidebar-link" onClick={() => navigate('/messages')}>
                                <span aria-hidden="true">✉</span> Messages
                            </Button>
                            <Button variant="light" className="feed-sidebar-link" onClick={() => navigate('/notifications')}>
                                <span aria-hidden="true">♡</span> Notifications
                            </Button>
                            <Button variant="light" className="feed-sidebar-link" onClick={() => navigate('/settings')}>
                                <span aria-hidden="true">⚙</span> Settings
                            </Button>
                        </Card.Body>
                    </Card>
                </Col>

                <Col xs={12} lg={6} xl={6}>
                    {error && <Message variant="danger" onClose={() => setError(null)}>{error}</Message>}
                    {message && <Message variant="success" onClose={() => setMessage(null)}>{message}</Message>}

                    <Card className="create-post-card mb-4">
                        <Card.Body>
                            <div className="composer-heading">
                                {userInfo.profilePicture ? (
                                    <Image src={userInfo.profilePicture} roundedCircle className="post-avatar" alt="" />
                                ) : (
                                    <div className="avatar-placeholder">{userInfo.username?.charAt(0)?.toUpperCase() || 'U'}</div>
                                )}
                                <div>
                                    <h5 className="mb-1">{editingPost ? 'Edit your post' : 'Create a post'}</h5>
                                    <span className="text-muted small">Share an update with your community</span>
                                </div>
                            </div>
                            <Form onSubmit={submitPost} className="composer-form">
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    maxLength={2000}
                                    placeholder="What would you like to share?"
                                    value={content}
                                    onChange={(event) => setContent(event.target.value)}
                                />
                                <div className="composer-meta">
                                    <span className="text-muted small">{content.length}/2000</span>
                                    {image && (
                                        <Button
                                            type="button"
                                            variant="link"
                                            size="sm"
                                            onClick={() => {
                                                setImage(null);
                                                if (fileInputRef.current) fileInputRef.current.value = '';
                                            }}
                                        >
                                            Remove image
                                        </Button>
                                    )}
                                </div>
                                <Form.Control
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    ref={fileInputRef}
                                    onChange={(event) => setImage(event.target.files?.[0] || null)}
                                    className="d-none"
                                />
                                {imagePreview && (
                                    <div className="composer-image-preview">
                                        <Image src={imagePreview} alt="Selected post preview" fluid />
                                    </div>
                                )}
                                <div className="composer-actions">
                                    <Button
                                        type="button"
                                        variant="light"
                                        className="attach-image-button"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        Add photo
                                    </Button>
                                    <div className="d-flex gap-2">
                                        {editingPost && (
                                            <Button type="button" variant="outline-secondary" onClick={resetForm}>
                                                Cancel
                                            </Button>
                                        )}
                                        <Button type="submit" variant="primary" disabled={submitting}>
                                            {submitting ? 'Saving...' : editingPost ? 'Save changes' : 'Post'}
                                        </Button>
                                    </div>
                                </div>
                            </Form>
                        </Card.Body>
                    </Card>

                    {loading && posts.length === 0 ? (
                        <Loader />
                    ) : posts.length === 0 ? (
                        <Card className="empty-state text-center p-5">
                            <div className="empty-state-icon" aria-hidden="true">✦</div>
                            <h5>No posts yet</h5>
                            <p className="text-muted mb-0">Your feed is ready. Share the first update.</p>
                        </Card>
                    ) : posts.map((post) => {
                        const authorId = post.user?._id || post.user;
                        const liked = (post.likes || []).some((id) => id.toString() === userInfo._id);
                        const ownsPost = authorId?.toString() === userInfo._id;
                        return (
                            <Card className="post-card mb-4" key={post._id}>
                                <Card.Body>
                                    <div className="post-header">
                                        <div className="post-author d-flex align-items-center">
                                            {post.user?.profilePicture ? (
                                                <Image
                                                    src={post.user.profilePicture}
                                                    roundedCircle
                                                    className="post-avatar me-2"
                                                    alt=""
                                                />
                                            ) : (
                                                <div className="avatar-placeholder me-2">
                                                    {post.user?.username?.charAt(0)?.toUpperCase() || 'U'}
                                                </div>
                                            )}
                                            <div>
                                                <Button
                                                    variant="link"
                                                    className="post-author-name p-0"
                                                    disabled={!authorId}
                                                    onClick={() => authorId && navigate(`/profile/${authorId}`)}
                                                >
                                                    {post.user?.username || 'Unknown user'}
                                                </Button>
                                                <div className="post-date">
                                                    {new Date(post.createdAt).toLocaleString()}
                                                </div>
                                            </div>
                                        </div>
                                        {ownsPost && (
                                            <Dropdown align="end">
                                                <Dropdown.Toggle
                                                    variant="light"
                                                    size="sm"
                                                    className="post-menu-toggle"
                                                    aria-label="Post options"
                                                >
                                                    More
                                                </Dropdown.Toggle>
                                                <Dropdown.Menu>
                                                    <Dropdown.Item onClick={() => startEditing(post)}>Edit post</Dropdown.Item>
                                                    <Dropdown.Item
                                                        className="text-danger"
                                                        onClick={() => setDeletePostId(post._id)}
                                                    >
                                                        Delete post
                                                    </Dropdown.Item>
                                                </Dropdown.Menu>
                                            </Dropdown>
                                        )}
                                    </div>

                                    {post.content && <Card.Text className="post-content">{post.content}</Card.Text>}
                                    {post.image && (
                                        <button
                                            type="button"
                                            className="post-image-button mb-3"
                                            onClick={() => setPreviewImage(post.image)}
                                            aria-label="Preview post image"
                                        >
                                            <Image src={post.image} fluid className="post-image" alt="Post" />
                                        </button>
                                    )}

                                    <div className="post-actions d-flex align-items-center gap-3">
                                        <Button
                                            variant={liked ? 'primary' : 'light'}
                                            size="sm"
                                            className={`like-button${liked ? ' liked' : ''}`}
                                            onClick={() => toggleLike(post._id)}
                                        >
                                            {liked ? 'Liked' : 'Like'} <span>{post.likes?.length || 0}</span>
                                        </Button>
                                        <Button
                                            variant="light"
                                            size="sm"
                                            className="comment-toggle"
                                            aria-expanded={Boolean(expandedComments[post._id])}
                                            onClick={() => setExpandedComments((current) => ({
                                                ...current,
                                                [post._id]: !current[post._id]
                                            }))}
                                        >
                                            Comments <span>{post.comments?.length || 0}</span>
                                        </Button>
                                    </div>

                                    {expandedComments[post._id] && (
                                    <div className="comments-section mt-3">
                                        {(post.comments || []).map((comment) => {
                                            const commentAuthorId = comment.user?._id || comment.user;
                                            const ownsComment = commentAuthorId?.toString() === userInfo._id;
                                            return (
                                                <div className="comment-row" key={comment._id}>
                                                    <div>
                                                        <strong>{comment.user?.username || 'User'}</strong>
                                                        <span className="ms-2">{comment.content}</span>
                                                        <div className="comment-date">
                                                            {new Date(comment.createdAt).toLocaleString()}
                                                        </div>
                                                    </div>
                                                    {ownsComment && (
                                                        <Button
                                                            variant="link"
                                                            size="sm"
                                                            className="text-danger"
                                                            onClick={() => deleteComment(post._id, comment._id)}
                                                        >
                                                            Delete
                                                        </Button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                        <Form
                                            className="comment-form d-flex gap-2 mt-3"
                                            onSubmit={(event) => addComment(event, post._id)}
                                        >
                                            <Form.Control
                                                size="sm"
                                                maxLength={500}
                                                placeholder="Write a comment..."
                                                value={commentDrafts[post._id] || ''}
                                                onChange={(event) => setCommentDrafts((current) => ({
                                                    ...current,
                                                    [post._id]: event.target.value
                                                }))}
                                            />
                                            <Button type="submit" size="sm" variant="primary">
                                                Send
                                            </Button>
                                        </Form>
                                    </div>
                                    )}
                                </Card.Body>
                            </Card>
                        );
                    })}

                    {loading && posts.length > 0 && <Loader />}
                    {!loading && page < pages && (
                        <div className="text-center mb-4">
                            <Button variant="outline-primary" onClick={() => loadPosts(page + 1)}>
                                Load more
                            </Button>
                        </div>
                    )}
                </Col>

                <Col lg={3} xl={3} className="home-sidebar home-right-sidebar">
                    <Card className="community-card">
                        <Card.Body>
                            <span className="community-kicker">YOUR COMMUNITY</span>
                            <h5 className="mt-2">A space for sharing</h5>
                            <p className="text-muted small">
                                Post updates, join conversations, and discover people through Explore.
                            </p>
                            <Button variant="outline-primary" size="sm" onClick={() => navigate('/explore')}>
                                Discover people
                            </Button>
                        </Card.Body>
                    </Card>
                    <Card className="community-card mt-3">
                        <Card.Body>
                            <h6>Make your feed yours</h6>
                            <p className="text-muted small mb-0">
                                Follow people you care about and share moments with your community.
                            </p>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <Modal show={Boolean(previewImage)} onHide={() => setPreviewImage(null)} centered size="xl">
                <Modal.Header closeButton>
                    <Modal.Title>Post image</Modal.Title>
                </Modal.Header>
                <Modal.Body className="post-preview-modal-body">
                    {previewImage && <Image src={previewImage} fluid alt="Expanded post" />}
                </Modal.Body>
            </Modal>

            <Modal show={Boolean(deletePostId)} onHide={() => setDeletePostId(null)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Delete this post?</Modal.Title>
                </Modal.Header>
                <Modal.Body>This action cannot be undone.</Modal.Body>
                <Modal.Footer>
                    <Button variant="light" onClick={() => setDeletePostId(null)} disabled={deleting}>
                        Cancel
                    </Button>
                    <Button variant="danger" onClick={deletePost} disabled={deleting}>
                        {deleting ? 'Deleting...' : 'Delete post'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
}

export default Home;
