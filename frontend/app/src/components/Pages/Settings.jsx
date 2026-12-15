import React from 'react';
import { Button, Card, Col, Container, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

function Settings() {
    const navigate = useNavigate();

    return (
        <Container className="settings-page py-4">
            <header className="settings-header">
                <span className="settings-eyebrow">ACCOUNT PREFERENCES</span>
                <h1>Settings</h1>
                <p>Manage your profile details and sign-in security.</p>
            </header>
            <Row className="g-3 settings-options">
                <Col md={6}>
                    <Card className="settings-option-card h-100">
                        <Card.Body>
                            <span className="settings-option-icon" aria-hidden="true">◉</span>
                            <span className="settings-option-kicker">YOUR PROFILE</span>
                            <h2>Profile information</h2>
                            <p className="text-muted">
                                Update your name, email, bio, location, website, and profile picture.
                            </p>
                            <Button variant="outline-primary" onClick={() => navigate('/profile')}>
                                Edit profile
                            </Button>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={6}>
                    <Card className="settings-option-card settings-security-option h-100">
                        <Card.Body>
                            <span className="settings-option-icon settings-security-icon" aria-hidden="true">✓</span>
                            <span className="settings-option-kicker">SIGN-IN PROTECTION</span>
                            <h2>Account security</h2>
                            <p className="text-muted">
                                Add authenticator-based two-factor authentication from your profile settings.
                            </p>
                            <Button variant="outline-primary" onClick={() => navigate('/profile')}>
                                Review security
                            </Button>
                        </Card.Body>
                    </Card>
                </Col>
                <Col xs={12}>
                    <Card className="settings-help-card">
                        <Card.Body>
                            <div>
                                <h2>Looking for something else?</h2>
                                <p className="text-muted mb-0">
                                    SocialBook currently keeps profile and security controls together on your profile page.
                                </p>
                            </div>
                            <Button variant="link" onClick={() => navigate('/about')}>
                                About SocialBook
                            </Button>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
}

export default Settings;
