import React, { useState, useEffect } from "react";
import { Button, Row, Col, Container, Form, Card, InputGroup, Spinner } from "react-bootstrap";
import { Link, useNavigate, useLocation } from "react-router-dom";
import Message from "../Message";
import axios from "axios";

export default function Login() {

    const navigate = useNavigate();
    const location = useLocation();
    const redirectTarget = new URLSearchParams(location.search).get("redirect");
    const redirect = redirectTarget && redirectTarget.startsWith("/") && !redirectTarget.startsWith("//")
        ? redirectTarget
        : "/";
    const [message, setMessage] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showPassword, setShowPassword] = useState(false);


    const handleClose = () => {
        setMessage(false);
    }

    const [FormValues, setFormValues] = useState({
        email: "",
        password: "",
        token: "",
    });

    const [FormErrors, setFormErrors] = useState({
        email: "",
        password: "",
        token: "",
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        const normalizedValue =
            name === "token"
                ? value.replace(/\D/g, "").slice(0, 6)
                : value;

        setFormValues({
            ...FormValues,
            [name]: normalizedValue,
        });
        ValidateField(name, normalizedValue);
    };

    const getValidationForm = (name) => {
        if (FormValues[name] === "") return "";
        return FormErrors[name] ? "is-invalid" : "is-valid";
    };

    const ValidateField = (name, value) => {
        let erromsg = null;
        switch (name) {


            case "email":
                const emailregex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
                if (!emailregex.test(value)) {
                    erromsg = "Invalid email format ...";
                }
                break;

            case "password":
                if (value.length < 6) {
                    erromsg = "Password must be at least 6 characters...";
                }
                break;

            case "token":
                if (value && !/^\d{6}$/.test(value)) {
                    erromsg = "OTP must be exactly six digits...";
                }
                break;

            default:
                break;
        }

        setFormErrors({
            ...FormErrors,
            [name]: erromsg,
        });
    };

    const clearForm = () => {
        setFormValues({
            email: "",
            password: "",
            token: "",

        });

    };

    
const submitHandler = async (e) => {
    e.preventDefault();

    if (!isFormValid()) {
        setError("Please fill in all required fields correctly.");
        return;
    }

    try {
        setLoading(true);
        setMessage(null);
        setError(null);

        const { data } = await axios.post(
            "/api/auth/login",
            FormValues,
            {
                headers: {
                    "Content-Type": "application/json",
                },
            }
        );

        localStorage.setItem("userInfo", JSON.stringify(data));

        setMessage("Login successful!");
        clearForm();
        navigate(redirect);

    } catch (error) {
        const errorMessage =
            error.response?.data?.detail ||
            error.response?.data?.message ||
            error.response?.data?.error ||
            error.response?.data?.non_field_errors?.[0] ||
            (error.response?.status === 401
                ? "Invalid email, password, or OTP. Please try again."
                : "Unable to login. Please try again.");

        setError(errorMessage);

    } finally {
        // Always stop loading, even when API returns 401
        setLoading(false);
    }
};



    const isFormValid = () => {
        return (
            !FormErrors.email &&
            !FormErrors.password &&
            (FormValues.token === "" || !FormErrors.token) &&
            FormValues.email !== "" &&
            FormValues.password !== ""
        );
    };

    useEffect(() => {
        const userInfo = localStorage.getItem("userInfo");
        if (userInfo) {
            navigate("/profile");
        }
    }, [ navigate]);

    return (
        <>
            <Container className="auth-page">
                <Row className="justify-content-center">

                    <Col xs={12} sm={10} md={8} lg={6} xl={5}>
                            <Card className="auth-card p-4 p-md-5 mt-4">
                                <Form onSubmit={submitHandler} className="auth-form">
                                    <div className="text-center mb-4">
                                        <span className="auth-brand-mark" aria-hidden="true">SB</span>
                                        <div className="eyebrow mt-3">WELCOME BACK</div>
                                        <h1 className="h2 mt-2">Sign in to SocialBook</h1>
                                        <p className="auth-description">
                                            Sign in to catch up with your people and conversations.
                                        </p>
                                    </div>
                                    {message && (
                                        <Message variant="success" onClose={handleClose}>
                                            {message}
                                        </Message>)}

                                    {error && (
                                        <Message variant="danger" onClose={handleClose}>
                                            {error}
                                        </Message>
                                    )}

                                    <Form.Group controlId="email" className="mt-3">
                                        <Form.Label>Email</Form.Label>
                                        <Form.Control
                                            type="email"
                                            placeholder="Enter your email"
                                            name="email"
                                            value={FormValues.email}
                                            onChange={handleChange}
                                            isInvalid={!!FormErrors.email}
                                            className={getValidationForm("email")}
                                        ></Form.Control>
                                        <Form.Control.Feedback type="invalid">
                                            {FormErrors.email}
                                        </Form.Control.Feedback>
                                    </Form.Group>


                                    <Form.Group className="mt-3">
                                        <Form.Label>Password</Form.Label>

                                        <InputGroup>
                                            <Form.Control
                                                type={showPassword ? "text" : "password"}
                                                placeholder="Enter your password"
                                                name="password"
                                                value={FormValues.password}
                                                onChange={handleChange}
                                                isInvalid={!!FormErrors.password}
                                                isValid={
                                                    FormValues.password.length > 0 &&
                                                    !FormErrors.password
                                                }
                                            />

                                            <Button
                                                type="button"
                                                variant="light"
                                                className="password-toggle"
                                                aria-label={showPassword ? "Hide password" : "Show password"}
                                                onClick={() => setShowPassword(!showPassword)}
                                            >
                                                {showPassword ? "Hide" : "Show"}
                                            </Button>
                                        </InputGroup>
                                    </Form.Group>

                                    {/* Two-Factor Authentication Token Input */}
                                    <Form.Group controlId="token" className="mt-3">
                                        <Form.Label>OTP</Form.Label>
                                        <Form.Text className="d-block mb-2">
                                            If two-factor authentication is enabled, enter your six-digit code.
                                        </Form.Text>
                                             <InputGroup>
                                        <Form.Control
                                            type="text"
                                            placeholder="Enter your OTP"
                                            name="token"
                                            value={FormValues.token}
                                            onChange={handleChange}
                                            inputMode="numeric"
                                            pattern="[0-9]{6}"
                                            maxLength={6}
                                            isInvalid={!!FormErrors.token}
                                            className={getValidationForm("token")}
                                        ></Form.Control>
                                        <Form.Control.Feedback type="invalid">
                                            {FormErrors.token}
                                        </Form.Control.Feedback>
                                            </InputGroup>
                                    </Form.Group>

                                    <Button
                                        type="submit"
                                        className="mt-4 w-100"
                                        variant="primary"
                                        disabled={loading || !isFormValid()}
                                    >
                                        {loading ? (
                                            <>
                                                <Spinner size="sm" animation="border" className="me-2" />
                                                Signing in...
                                            </>
                                        ) : 'Sign in'}
                                    </Button>

                                    <div className="pt-4 text-center">
                                        <span className="text-muted">New to socialbook? </span>
                                        <Link to="/signup">Sign Up</Link>
                                    </div>

                                </Form>
                            </Card>
                    </Col>
                </Row>
            </Container>
        </>
    );
}
