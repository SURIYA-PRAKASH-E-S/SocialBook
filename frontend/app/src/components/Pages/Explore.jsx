import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, Col, Container, Form, Image, Row } from 'react-bootstrap';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import Loader from '../Loader';
import Message from '../Message';

function Explore() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const keyword = searchParams.get('keyword') || '';
    const [searchInput, setSearchInput] = useState(keyword);
    const userInfo = useMemo(() => {
        try {
            return JSON.parse(localStorage.getItem('userInfo'));
        } catch {
            return null;
        }
    }, []);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [updatingFollows, setUpdatingFollows] = useState([]);

    useEffect(() => {
        setSearchInput(keyword);
    }, [keyword]);

    useEffect(() => {
        if (!userInfo) {
            navigate('/login');
            return;
        }
        const searchUsers = async () => {
            try {
                setLoading(true);
                setError(null);
                const { data } = await axios.get(
                    `/api/users/search?keyword=${encodeURIComponent(keyword)}`,
                    { headers: { Authorization: `Bearer ${userInfo.token}` } }
                );
                setUsers(data);
            } catch (requestError) {
                setError(requestError.response?.data?.message || 'Unable to search users');
            } finally {
                setLoading(false);
            }
        };
        searchUsers();
    }, [keyword, navigate, userInfo]);

    const toggleFollow = async (targetUser) => {
        const isFollowing = targetUser.followers?.some(
            (id) => (typeof id === 'object' ? id._id : id) === userInfo._id
        );
        if (updatingFollows.includes(targetUser._id)) return;
        const endpoint = isFollowing ? 'unfollow' : 'follow';
        try {
            setUpdatingFollows((current) => [...current, targetUser._id]);
            setError(null);
            await axios.post(
                `/api/users/${endpoint}/${targetUser._id}`,
                {},
                { headers: { Authorization: `Bearer ${userInfo.token}` } }
            );
            setUsers((current) => current.map((user) => {
                if (user._id !== targetUser._id) return user;
                const followers = user.followers || [];
                return {
                    ...user,
                    followers: isFollowing
                        ? followers.filter((id) => (typeof id === 'object' ? id._id : id) !== userInfo._id)
                        : [...followers, userInfo._id]
                };
            }));
        } catch (requestError) {
            setError(requestError.response?.data?.message || 'Unable to update follow status');
        } finally {
            setUpdatingFollows((current) => current.filter((id) => id !== targetUser._id));
        }
    };

    const submitSearch = (event) => {
        event.preventDefault();
        const nextKeyword = searchInput.trim();
        navigate(nextKeyword ? `/explore?keyword=${encodeURIComponent(nextKeyword)}` : '/explore');
    };

    if (!userInfo) return null;

    return (
        <Container className="explore-page py-4">
            <section className="explore-hero mb-4">
                <span className="explore-eyebrow">DISCOVER YOUR COMMUNITY</span>
                <h1>Find your people</h1>
                <p>Search SocialBook profiles and connect with people you know.</p>
                <Form className="explore-search-form" onSubmit={submitSearch}>
                    <Form.Control
                        type="search"
                        aria-label="Search users"
                        placeholder="Search by username"
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                    />
                    <Button type="submit" variant="primary" disabled={loading}>
                        Search
                    </Button>
                </Form>
            </section>

            {error && <Message variant="danger" onClose={() => setError(null)}>{error}</Message>}
            <div className="explore-results-heading">
                <div>
                    <h2>{keyword ? 'Search results' : 'People'}</h2>
                    {keyword && <p className="text-muted mb-0">Results for “{keyword}”</p>}
                </div>
                {!loading && users.length > 0 && (
                    <span className="explore-result-count">
                        {users.length} {users.length === 1 ? 'profile' : 'profiles'}
                    </span>
                )}
            </div>

            {loading ? <Loader /> : users.length === 0 ? (
                <Card className="explore-empty-state text-center">
                    <div className="explore-empty-icon" aria-hidden="true">⌕</div>
                    <h3>{keyword ? 'No profiles found' : 'Start exploring'}</h3>
                    <p className="text-muted mb-0">
                        {keyword
                            ? `We couldn't find anyone matching “${keyword}”. Try another username.`
                            : 'Search for a username to find and connect with people.'}
                    </p>
                </Card>
            ) : (
                <Row className="g-3 explore-results-grid">
                    {users.map((profile) => (
                        <Col xs={12} md={6} lg={4} key={profile._id}>
                            <Card className="explore-user-card h-100">
                                <Card.Body>
                                    {profile.profilePicture ? (
                                        <Image
                                            src={profile.profilePicture}
                                            roundedCircle
                                            className="explore-avatar"
                                            alt={`${profile.username} profile`}
                                        />
                                    ) : (
                                        <div className="avatar-placeholder explore-avatar">
                                            {profile.username?.charAt(0)?.toUpperCase() || 'U'}
                                        </div>
                                    )}
                                    <div className="explore-user-details">
                                        <Button
                                            variant="link"
                                            className="explore-username"
                                            onClick={() => navigate(`/profile/${profile._id}`)}
                                        >
                                            {profile.username}
                                        </Button>
                                        <div className="text-muted small">{profile.followers?.length || 0} followers</div>
                                    </div>
                                    {profile._id !== userInfo._id && (
                                        <Button
                                            size="sm"
                                            className="explore-follow-button"
                                            variant={
                                                profile.followers?.some(
                                                    (id) => (typeof id === 'object' ? id._id : id) === userInfo._id
                                                ) ? 'outline-primary' : 'primary'
                                            }
                                            onClick={() => toggleFollow(profile)}
                                            disabled={updatingFollows.includes(profile._id)}
                                        >
                                            {updatingFollows.includes(profile._id)
                                                ? 'Saving...'
                                                : profile.followers?.some(
                                                (id) => (typeof id === 'object' ? id._id : id) === userInfo._id
                                                ) ? 'Unfollow' : 'Follow'}
                                        </Button>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                    ))}
                </Row>
            )}
        </Container>
    );
}

export default Explore;
