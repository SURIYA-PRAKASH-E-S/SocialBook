import React from 'react';
import { Container } from 'react-bootstrap';

function Footer() {
    return (
        <footer className="app-footer">
            <Container fluid className="app-footer-inner">
                <span>SocialBook</span>
                <span>Connect, share, and stay in touch.</span>
            </Container>
        </footer>
    );
}

export default Footer;
