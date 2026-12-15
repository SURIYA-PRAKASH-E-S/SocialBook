import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, Col, Container, Form, Image, Modal, Row } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import Loader from '../Loader';
import Message from '../Message';
import QRCode from 'qrcode';

const getRelatedUserId = (user) => (typeof user === 'object' ? user?._id : user);

const updateStoredUser = (updates) => {
    try {
        const storedUser = JSON.parse(localStorage.getItem('userInfo') || 'null');
        if (!storedUser) return;
        localStorage.setItem('userInfo', JSON.stringify({ ...storedUser, ...updates }));
        window.dispatchEvent(new Event('userInfoUpdated'));
    } catch (storageError) {
        console.error('Unable to update saved user information.', storageError);
    }
};

function Profile() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    const [uploadingPicture, setUploadingPicture] = useState(false);
    const [enablingTwoFactor, setEnablingTwoFactor] = useState(false);
    const [followingLoading, setFollowingLoading] = useState(false);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [qrCodeUrl, setQrCodeUrl] = useState(null);
    const [posts, setPosts] = useState([]);
    const [editMode, setEditMode] = useState(false);
    const [profilePicture, setProfilePicture] = useState(null);
    const [profilePicturePreview, setProfilePicturePreview] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const fileInputRef = useRef(null);
    const [form, setForm] = useState({
        username: '',
        email: '',
        bio: '',
        location: '',
        website: ''
    });

    const userInfo = useMemo(() => {
        try {
            return JSON.parse(localStorage.getItem('userInfo'));
        } catch {
            return null;
        }
    }, []);

    const currentUserId = userInfo?._id?.toString();
    const isOtherProfile = Boolean(id && id !== currentUserId);
    const isFollowing = (user?.followers || []).some(
        (follower) => getRelatedUserId(follower)?.toString() === currentUserId
    );

    useEffect(() => {
        if (!profilePicture) {
            setProfilePicturePreview(null);
            return undefined;
        }
        const previewUrl = URL.createObjectURL(profilePicture);
        setProfilePicturePreview(previewUrl);
        return () => URL.revokeObjectURL(previewUrl);
    }, [profilePicture]);

    useEffect(() => {
        if (!userInfo?.token) {
            navigate('/login');
            return undefined;
        }
        let isCurrent = true;

        const fetchUserProfile = async () => {
            try {
                setLoading(true);
                setError(null);
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                const endpoint = id ? `/api/users/${id}/profile` : '/api/users/profile';
                const profileResponse = await axios.get(endpoint, config);
                if (!isCurrent) return;

                const profile = profileResponse.data;
                const profileId = (id || userInfo._id)?.toString();
                let profilePosts = [];
                try {
                    const postsResponse = await axios.get('/api/posts?page=1&limit=100', config);
                    profilePosts = postsResponse.data.posts || [];
                } catch (postsError) {
                    if (isCurrent) {
                        setError(postsError.response?.data?.message || 'Unable to load profile posts.');
                    }
                }
                if (!isCurrent) return;
                setUser(profile);
                setForm({
                    username: profile.username || '',
                    email: profile.email || '',
                    bio: profile.bio || '',
                    location: profile.location || '',
                    website: profile.website || ''
                });
                setPosts(profilePosts.filter((post) => {
                    const authorId = post.user?._id || post.user;
                    return authorId?.toString() === profileId;
                }));
            } catch (requestError) {
                if (isCurrent) {
                    setError(requestError.response?.data?.message || 'Unable to load this profile.');
                }
            } finally {
                if (isCurrent) setLoading(false);
            }
        };

        fetchUserProfile();
        return () => {
            isCurrent = false;
        };
    }, [navigate, id, userInfo]);

    const enableTwoFactor = async () => {
        try {
            setEnablingTwoFactor(true);
            setError(null);
            setMessage(null);
            const { data } = await axios.post(
                '/api/auth/enable-2fa',
                {},
                { headers: { Authorization: `Bearer ${userInfo.token}` } }
            );
            const qrCode = await QRCode.toDataURL(data.secret, { width: 240, margin: 2 });
            setQrCodeUrl(qrCode);
            setUser((current) => ({ ...current, twoFactorAuth: true }));
            setMessage('Two-factor authentication enabled successfully.');
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || 'Unable to enable two-factor authentication.');
        } finally {
            setEnablingTwoFactor(false);
        }
    };

    const toggleRelationship = async () => {
        try {
            setFollowingLoading(true);
            setError(null);
            await axios.post(
                `/api/users/${isFollowing ? 'unfollow' : 'follow'}/${id}`,
                {},
                { headers: { Authorization: `Bearer ${userInfo.token}` } }
            );
            setUser((current) => ({
                ...current,
                followers: isFollowing
                    ? (current.followers || []).filter(
                        (follower) => getRelatedUserId(follower)?.toString() !== currentUserId
                    )
                    : [...(current.followers || []), currentUserId]
            }));
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to update follow status.');
        } finally {
            setFollowingLoading(false);
        }
    };

    const saveProfile = async (event) => {
        event.preventDefault();
        try {
            setSavingProfile(true);
            setError(null);
            setMessage(null);
            const { data } = await axios.put(
                '/api/users/profile',
                form,
                { headers: { Authorization: `Bearer ${userInfo.token}` } }
            );
            setUser((current) => ({ ...current, ...data }));
            updateStoredUser({
                username: data.username || form.username,
                email: data.email || form.email
            });
            setEditMode(false);
            setMessage('Profile updated successfully.');
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to update profile.');
        } finally {
            setSavingProfile(false);
        }
    };

    const uploadProfilePicture = async (event) => {
        event.preventDefault();
        if (!profilePicture) return;
        try {
            setUploadingPicture(true);
            setError(null);
            setMessage(null);
            const formData = new FormData();
            formData.append('profilePicture', profilePicture);
            const { data } = await axios.post(
                '/api/users/profile/upload',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${userInfo.token}`,
                        'Content-Type': 'multipart/form-data'
                    }
                }
            );
            setUser((current) => ({ ...current, profilePicture: data.profilePicture }));
            updateStoredUser({ profilePicture: data.profilePicture });
            setProfilePicture(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            setMessage('Profile picture updated successfully.');
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to upload profile picture.');
        } finally {
            setUploadingPicture(false);
        }
    };

    if (loading) {
        return <Container className="profile-page py-5"><Loader /></Container>;
    }

    if (!user) {
        return (
            <Container className="profile-page py-5">
                {error && <Message variant="danger">{error}</Message>}
                <Card className="profile-not-found text-center">
                    <div className="profile-not-found-icon" aria-hidden="true">?</div>
                    <h1>Profile not found</h1>
                    <p className="text-muted">This profile may no longer be available.</p>
                    <Button variant="primary" onClick={() => navigate('/')}>Back to Home</Button>
                </Card>
            </Container>
        );
    }

    return (
        <Container className="profile-page py-4">
            {error && <Message variant="danger" onClose={() => setError(null)}>{error}</Message>}
            {message && <Message variant="success" onClose={() => setMessage(null)}>{message}</Message>}

            <Card className="profile-hero-card mb-4">
                <div className="profile-cover" />
                <div className="profile-hero-content">
                    <div className="profile-identity">
                        {profilePicturePreview || user.profilePicture ? (
                            <Image
                                src={profilePicturePreview || user.profilePicture}
                                roundedCircle
                                className="profile-avatar"
                                alt={`${user.username} profile`}
                            />
                        ) : (
                            <div className="profile-avatar profile-avatar-placeholder">
                                {user.username?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                        )}
                        <div className="profile-identity-copy">
                            <h1>{user.username}</h1>
                            {user.email && <p className="text-muted mb-1">{user.email}</p>}
                            {user.location && <span className="profile-location">{user.location}</span>}
                        </div>
                    </div>
                    <div className="profile-hero-actions">
                        {isOtherProfile ? (
                            <>
                                <Button
                                    variant={isFollowing ? 'outline-primary' : 'primary'}
                                    onClick={toggleRelationship}
                                    disabled={followingLoading}
                                >
                                    {followingLoading ? 'Saving...' : isFollowing ? 'Unfollow' : 'Follow'}
                                </Button>
                                <Button variant="outline-primary" onClick={() => navigate(`/messages?user=${id}`)}>
                                    Message
                                </Button>
                            </>
                        ) : (
                            <Button variant="primary" onClick={() => setEditMode((current) => !current)}>
                                {editMode ? 'Close editor' : 'Edit profile'}
                            </Button>
                        )}
                    </div>
                </div>
                <div className="profile-statistics">
                    <div><strong>{(user.followers || []).length}</strong><span>Followers</span></div>
                    <div><strong>{(user.followings || []).length}</strong><span>Following</span></div>
                    <div><strong>{user.postsCount ?? posts.length}</strong><span>Posts</span></div>
                </div>
            </Card>

            <Row className="g-4">
                <Col lg={4} className="profile-side-column">
                    <Card className="profile-section-card mb-4">
                        <Card.Body>
                            <h2 className="profile-section-title">About</h2>
                            <p className="profile-bio">{user.bio || 'This person has not added a bio yet.'}</p>
                            {user.location && (
                                <div className="profile-detail-row">
                                    <span className="profile-detail-label">Location</span>
                                    <span>{user.location}</span>
                                </div>
                            )}
                            {user.website && (
                                <div className="profile-detail-row">
                                    <span className="profile-detail-label">Website</span>
                                    <span className="profile-website">{user.website}</span>
                                </div>
                            )}
                            {user.createdAt && (
                                <div className="profile-detail-row">
                                    <span className="profile-detail-label">Joined</span>
                                    <span>{new Date(user.createdAt).toLocaleDateString(undefined, {
                                        month: 'long',
                                        year: 'numeric'
                                    })}</span>
                                </div>
                            )}
                        </Card.Body>
                    </Card>

                    {!isOtherProfile && (
                        <>
                            <Card className="profile-section-card mb-4">
                                <Card.Body>
                                    <h2 className="profile-section-title">Profile picture</h2>
                                    <p className="text-muted small">Choose a JPG or PNG image up to 5 MB.</p>
                                    <Form onSubmit={uploadProfilePicture}>
                                        <Form.Control
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/jpeg,image/png"
                                            aria-label="Choose profile picture"
                                            onChange={(event) => setProfilePicture(event.target.files?.[0] || null)}
                                        />
                                        {profilePicturePreview && (
                                            <div className="profile-upload-preview mt-3">
                                                <Image src={profilePicturePreview} fluid alt="Selected profile preview" />
                                                <Button
                                                    type="button"
                                                    variant="link"
                                                    onClick={() => {
                                                        setProfilePicture(null);
                                                        if (fileInputRef.current) fileInputRef.current.value = '';
                                                    }}
                                                >
                                                    Remove selection
                                                </Button>
                                            </div>
                                        )}
                                        {profilePicture && (
                                            <Button
                                                type="submit"
                                                variant="primary"
                                                className="mt-3 w-100"
                                                disabled={uploadingPicture}
                                            >
                                                {uploadingPicture ? 'Uploading...' : 'Upload picture'}
                                            </Button>
                                        )}
                                    </Form>
                                </Card.Body>
                            </Card>

                            <Card className="profile-section-card profile-security-card">
                                <Card.Body>
                                    <span className="profile-security-label">ACCOUNT SECURITY</span>
                                    <h2 className="profile-section-title mt-2">Two-factor authentication</h2>
                                    {user.twoFactorAuth ? (
                                        <p className="profile-security-enabled mb-0">Enabled for your account</p>
                                    ) : (
                                        <>
                                            <p className="text-muted small">
                                                Add an authenticator app as an extra sign-in step.
                                            </p>
                                            <Button
                                                variant="outline-primary"
                                                onClick={enableTwoFactor}
                                                disabled={enablingTwoFactor}
                                            >
                                                {enablingTwoFactor ? 'Setting up...' : 'Set up 2FA'}
                                            </Button>
                                        </>
                                    )}
                                    {qrCodeUrl && (
                                        <div className="profile-qr-code mt-3">
                                            <p className="small mb-2">Scan this code with your authenticator app.</p>
                                            <Image src={qrCodeUrl} alt="Two-factor authentication QR code" />
                                        </div>
                                    )}
                                </Card.Body>
                            </Card>
                        </>
                    )}
                </Col>

                <Col lg={8}>
                    {editMode && !isOtherProfile && (
                        <Card className="profile-section-card profile-edit-card mb-4">
                            <Card.Body>
                                <h2 className="profile-section-title">Edit your profile</h2>
                                <Form onSubmit={saveProfile}>
                                    <Row className="g-3">
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label>Username</Form.Label>
                                                <Form.Control
                                                    required
                                                    minLength={3}
                                                    maxLength={30}
                                                    value={form.username}
                                                    onChange={(event) => setForm((current) => ({
                                                        ...current,
                                                        username: event.target.value
                                                    }))}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label>Email</Form.Label>
                                                <Form.Control
                                                    required
                                                    type="email"
                                                    value={form.email}
                                                    onChange={(event) => setForm((current) => ({
                                                        ...current,
                                                        email: event.target.value
                                                    }))}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col xs={12}>
                                            <Form.Group>
                                                <Form.Label>Bio</Form.Label>
                                                <Form.Control
                                                    as="textarea"
                                                    rows={3}
                                                    maxLength={500}
                                                    value={form.bio}
                                                    onChange={(event) => setForm((current) => ({
                                                        ...current,
                                                        bio: event.target.value
                                                    }))}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label>Location</Form.Label>
                                                <Form.Control
                                                    maxLength={100}
                                                    value={form.location}
                                                    onChange={(event) => setForm((current) => ({
                                                        ...current,
                                                        location: event.target.value
                                                    }))}
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label>Website</Form.Label>
                                                <Form.Control
                                                    type="url"
                                                    maxLength={200}
                                                    value={form.website}
                                                    onChange={(event) => setForm((current) => ({
                                                        ...current,
                                                        website: event.target.value
                                                    }))}
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                    <div className="d-flex justify-content-end gap-2 mt-4">
                                        <Button type="button" variant="light" onClick={() => setEditMode(false)}>
                                            Cancel
                                        </Button>
                                        <Button type="submit" variant="primary" disabled={savingProfile}>
                                            {savingProfile ? 'Saving...' : 'Save changes'}
                                        </Button>
                                    </div>
                                </Form>
                            </Card.Body>
                        </Card>
                    )}

                    <Card className="profile-section-card profile-posts-card">
                        <Card.Body>
                            <div className="profile-posts-heading">
                                <div>
                                    <h2 className="profile-section-title mb-1">Posts</h2>
                                    <p className="text-muted small mb-0">Updates shared by {user.username}</p>
                                </div>
                                <span className="profile-posts-count">{user.postsCount ?? posts.length}</span>
                            </div>
                            {posts.length === 0 ? (
                                <div className="profile-empty-posts">
                                    <div className="explore-empty-icon" aria-hidden="true">✦</div>
                                    <h3>No posts yet</h3>
                                    <p className="text-muted mb-0">
                                        {isOtherProfile ? 'There are no posts to show here yet.' : 'Your posts will appear here.'}
                                    </p>
                                </div>
                            ) : (
                                <Row className="g-3 profile-post-grid">
                                    {posts.map((post) => (
                                        <Col xs={6} md={4} key={post._id}>
                                            {post.image ? (
                                                <button
                                                    type="button"
                                                    className="profile-grid-image-button"
                                                    onClick={() => setPreviewImage(post.image)}
                                                    aria-label="Preview post image"
                                                >
                                                    <Image src={post.image} className="profile-post-image" alt={`Post by ${user.username}`} />
                                                </button>
                                            ) : (
                                                <div className="profile-post-text">{post.content || 'Post'}</div>
                                            )}
                                        </Col>
                                    ))}
                                </Row>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <Modal show={Boolean(previewImage)} onHide={() => setPreviewImage(null)} centered size="xl">
                <Modal.Header closeButton>
                    <Modal.Title>Post image</Modal.Title>
                </Modal.Header>
                <Modal.Body className="post-preview-modal-body">
                    {previewImage && <Image src={previewImage} fluid alt={`Post by ${user.username}`} />}
                </Modal.Body>
            </Modal>
        </Container>
    );
}

export default Profile;
