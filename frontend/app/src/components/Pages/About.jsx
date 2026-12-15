import React from 'react';
import { Button, Card, Col, Container, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

function About() {
  const navigate = useNavigate();

  return (
    <Container className="about-page py-4">
      <section className="about-hero">
        <span className="about-eyebrow">ABOUT SOCIALBOOK</span>
        <h1>Closer to the people who matter.</h1>
        <p>
          SocialBook brings sharing, conversation, and community into one
          welcoming space.
        </p>
        <div className="about-hero-actions">
          <Button variant="primary" onClick={() => navigate('/explore')}>
            Explore people
          </Button>
          <Button variant="outline-primary" onClick={() => navigate('/signup')}>
            Join SocialBook
          </Button>
        </div>
      </section>

      <Row className="g-3 about-feature-grid">
        <Col md={6} lg={4}>
          <Card className="about-feature-card h-100">
            <Card.Body>
              <span className="about-feature-icon" aria-hidden="true">✦</span>
              <h2>Share your moments</h2>
              <p className="text-muted mb-0">
                Publish updates and photos, then join the conversation through likes and comments.
              </p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6} lg={4}>
          <Card className="about-feature-card h-100">
            <Card.Body>
              <span className="about-feature-icon about-feature-icon-teal" aria-hidden="true">◎</span>
              <h2>Find your community</h2>
              <p className="text-muted mb-0">
                Discover profiles, follow people, and keep up with the updates they share.
              </p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6} lg={4}>
          <Card className="about-feature-card h-100">
            <Card.Body>
              <span className="about-feature-icon about-feature-icon-coral" aria-hidden="true">✉</span>
              <h2>Stay connected</h2>
              <p className="text-muted mb-0">
                Continue conversations with real-time messaging and timely activity notifications.
              </p>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <section className="about-security-card">
        <div>
          <span className="about-eyebrow">ACCOUNT CONTROL</span>
          <h2>Security that stays within reach.</h2>
          <p>
            SocialBook supports JWT sign-in and optional authenticator-based two-factor authentication.
          </p>
        </div>
        <Button variant="outline-primary" onClick={() => navigate('/settings')}>
          Account settings
        </Button>
      </section>
    </Container>
  );
}

export default About;
