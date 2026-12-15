import React, { useEffect, useState } from 'react';
import {
    Badge,
    Button,
    Container,
    Form,
    FormControl,
    Image,
    Nav,
    Navbar,
    NavDropdown
} from 'react-bootstrap';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';

function Header() {
    const [user, setUser] = useState(null);
    const [searchKeyword, setSearchKeyword] = useState('');
    const [unreadCount, setUnreadCount] = useState(0);
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const syncUser = () => {
            const storedUser = localStorage.getItem('userInfo');
            if (!storedUser) {
                setUser(null);
                setUnreadCount(0);
                return null;
            }

            try {
                const parsedUser = JSON.parse(storedUser);
                setUser(parsedUser);
                return parsedUser;
            } catch {
                localStorage.removeItem('userInfo');
                setUser(null);
                setUnreadCount(0);
                return null;
            }
        };

        const parsedUser = syncUser();
        if (parsedUser?.token) {
            axios.get('/api/notifications', {
                headers: { Authorization: `Bearer ${parsedUser.token}` }
            }).then(({ data }) => setUnreadCount(data.unreadCount)).catch(() => {});
        }

        window.addEventListener('userInfoUpdated', syncUser);
        window.addEventListener('storage', syncUser);
        return () => {
            window.removeEventListener('userInfoUpdated', syncUser);
            window.removeEventListener('storage', syncUser);
        };
    }, [location.pathname]);

    const logoutHandler = () => {
        localStorage.removeItem('userInfo');
        setUser(null);
        navigate('/login');
    };

    const searchHandler = (event) => {
        event.preventDefault();
        const keyword = searchKeyword.trim();
        navigate(keyword ? `/explore?keyword=${encodeURIComponent(keyword)}` : '/explore');
    };

    const linkClassName = ({ isActive }) =>
        `social-nav-link${isActive ? ' active' : ''}`;

    return (
        <Navbar expand="xl" className="social-navbar sticky-top">
            <Container fluid className="social-navbar-inner">
                <Navbar.Brand as={Link} to="/" className="social-brand">
                    <span className="social-brand-mark" aria-hidden="true">S</span>
                    <span>SocialBook</span>
                </Navbar.Brand>

                <Navbar.Toggle
                    aria-controls="social-navbar-content"
                    aria-label="Toggle navigation"
                />

                <Navbar.Collapse id="social-navbar-content">
                    <Nav className="social-nav-links">
                        <Nav.Link as={NavLink} to="/" end className={linkClassName}>
                            Home
                        </Nav.Link>
                        <Nav.Link as={NavLink} to="/about" className={linkClassName}>
                            About
                        </Nav.Link>
                        {user && (
                            <>
                                <Nav.Link as={NavLink} to="/explore" className={linkClassName}>
                                    Explore
                                </Nav.Link>
                                <Nav.Link as={NavLink} to="/messages" className={linkClassName}>
                                    Messages
                                </Nav.Link>
                                <Nav.Link as={NavLink} to="/notifications" className={linkClassName}>
                                    Notifications
                                    {unreadCount > 0 && (
                                        <Badge bg="danger" pill className="ms-2">
                                            {unreadCount}
                                        </Badge>
                                    )}
                                </Nav.Link>
                            </>
                        )}
                    </Nav>

                    <div className="social-navbar-actions">
                        <Form className="social-search" role="search" onSubmit={searchHandler}>
                            <FormControl
                                type="search"
                                placeholder="Search people"
                                aria-label="Search people"
                                value={searchKeyword}
                                onChange={(event) => setSearchKeyword(event.target.value)}
                            />
                            <Button variant="primary" type="submit">Search</Button>
                        </Form>

                        <NavDropdown
                            title={user ? (
                                <span className="profile-menu-title">
                                    {user.profilePicture ? (
                                        <Image
                                            src={user.profilePicture}
                                            roundedCircle
                                            className="navbar-avatar"
                                            alt=""
                                        />
                                    ) : (
                                        <span className="navbar-avatar avatar-initial" aria-hidden="true">
                                            {user.username?.charAt(0)?.toUpperCase() || 'U'}
                                        </span>
                                    )}
                                    <span className="profile-menu-name">{user.username}</span>
                                </span>
                            ) : 'Sign in'}
                            id="social-user-menu"
                            align="end"
                            menuVariant="light"
                        >
                            {user ? (
                                <>
                                    <NavDropdown.Item as={Link} to="/profile">Profile</NavDropdown.Item>
                                    <NavDropdown.Item as={Link} to="/settings">Settings</NavDropdown.Item>
                                    <NavDropdown.Divider />
                                    <NavDropdown.Item as="button" onClick={logoutHandler}>
                                        Log out
                                    </NavDropdown.Item>
                                </>
                            ) : (
                                <>
                                    <NavDropdown.Item as={Link} to="/login">Login</NavDropdown.Item>
                                    <NavDropdown.Item as={Link} to="/signup">Create account</NavDropdown.Item>
                                </>
                            )}
                        </NavDropdown>
                    </div>
                </Navbar.Collapse>
            </Container>
        </Navbar>
    );
}

export default Header;
