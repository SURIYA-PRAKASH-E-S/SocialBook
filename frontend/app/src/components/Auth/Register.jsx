import React, { useState } from 'react'
import { Container, Form, Row, Col, Button, InputGroup, Card, Spinner } from 'react-bootstrap'
import Message from '../Message'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios';

function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirect = location.search ? location.search.split('=')[1] : '/';
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);


  const [formValues, setFormValues] = useState({
    username: "",
    email: "",
    password: "",
    confirmpassword: "",
    termsAccepted: false,
  });
  const passwordChecks = [
    formValues.password.length >= 6,
    /[a-z]/.test(formValues.password),
    /[A-Z]/.test(formValues.password),
    /[0-9]/.test(formValues.password),
    /[_$@ *!]/.test(formValues.password),
  ];
  const passwordStrength = passwordChecks.filter(Boolean).length;

  const [formErrors, setFormErrors] = useState({
    username: "",
    email: "",
    password: "",
    confirmpassword: "",
    termsAccepted: false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === "checkbox" ? checked : value;

    setFormValues({ ...formValues, [name]: newValue });
    ValidateField(name, newValue);
  }

  const ValidateField = (name, value) => {
    let erromsg = null;
    switch (name) {
      case "username":
        if (!value) {
          erromsg = "Username is required ...";
        }
        break;

      case "email":
        const emailregex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailregex.test(value)) {
          erromsg = "Invalid email format ...";
        }
        break;

      case "password":
        const minLength = 6;
        const passwordregex = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[_$@ *!])[A-Za-z0-9_$@ *!]{6,}$/;

        if (value.length < minLength || !passwordregex.test(value)) {
          erromsg =
            "Password must include at least [1-9][a-z][A-Z][_$@*!..] and minimum length is 6 characters..!!";
        }
        break;
      case "confirmpassword":
        if (value !== formValues.password) {
          erromsg = "Password do not match..!!";
        }
        break;

      case "termsAccepted":
        if (!value) {
          erromsg = "You must accept terms and conditions...";
        }
        break;

      default:
        break;
    }

    setFormErrors({
      ...formErrors,
      [name]: erromsg,
    });
  };

  const getValidationClass = (name) => {
    if (formErrors[name] === "") return "";
    return formErrors[name] ? "is-invalid" : "is-valid";
  }

  const clearForm = () => {
    setFormValues({
      username: "",
      email: "",
      password: "",
      confirmpassword: "",
      termsAccepted: false,
    });
  };

  const isFormValid = () => {
    return (
      Object.values(formErrors).every((error) => error === null) &&
      Object.entries(formValues)
        .filter(([name]) => name !== "termsAccepted")
        .every(([, value]) => value !== "") &&
      formValues.password === formValues.confirmpassword &&
      formValues.termsAccepted
    );
  };


  const submitHandler = async (e) => {
    e.preventDefault();

    if (!isFormValid()) {
      setMessage("Please fill all the fields correctly before submitting.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");
      setError(null);

      const config = {
        headers: {
          "Content-Type": "application/json",
        },
      };

      const { data } = await axios.post(
        "/api/auth/signup",
        {
          username: formValues.username,
          email: formValues.email,
          password: formValues.password,
        },
        config
      );

      localStorage.setItem("userInfo", JSON.stringify(data));

      clearForm();
      navigate(redirect);

    } catch (err) {
      setError(
        err.response?.data?.message || err.message
      );
    } finally {
      setLoading(false);
    }
  };

  // useEffect(() => {
  //   if (localStorage.getItem("userInfo")) {
  //     navigate(redirect);
  //   }
  // }, [navigate, redirect]);

  return (
    <>
      <Container className="auth-page mt-3">
        <Row className="justify-content-center">
            <Col xs={12} sm={10} md={8} lg={6} xl={5}>
              <Card className="auth-card p-4 p-md-5">
                <Form onSubmit={submitHandler} className="auth-form">
                  <div className="text-center mb-4">
                    <span className="auth-brand-mark" aria-hidden="true">SB</span>
                    <div className="eyebrow mt-3">JOIN THE COMMUNITY</div>
                    <h1 className="h2 mt-2">Create your account</h1>
                    <p className="auth-description">
                      Make a space for your stories, friends, and conversations.
                    </p>
                  </div>
                  {message && (
                    <Message variant="success">
                      {message}
                    </Message>
                  )}

                  {error && (
                    <Message variant="danger">
                      {error}
                    </Message>
                  )}
                  <Form.Group controlId="username">
                    <Form.Label>Username</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Enter your username"
                      name="username"
                      value={formValues.username}
                      onChange={handleChange}
                      isInvalid={!!formErrors.username}
                      className={getValidationClass("username")}
                    ></Form.Control>
                    <Form.Control.Feedback type="invalid">
                      {formErrors.username}
                    </Form.Control.Feedback>
                  </Form.Group>



                  <Form.Group controlId="email" className="mt-3">
                    <Form.Label>Email</Form.Label>
                    <Form.Control
                      type="email"
                      placeholder="Enter your email"
                      name="email"
                      value={formValues.email}
                      onChange={handleChange}
                      isInvalid={!!formErrors.email}
                      className={getValidationClass("email")}
                    ></Form.Control>
                    <Form.Control.Feedback type="invalid">
                      {formErrors.email}
                    </Form.Control.Feedback>
                  </Form.Group>




                  <Form.Group className="mt-3">
                    <Form.Label>Password</Form.Label>

                    <InputGroup>
                      <Form.Control
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        name="password"
                        value={formValues.password}
                        onChange={handleChange}
                        isInvalid={!!formErrors.password}
                        isValid={
                          formValues.password.length > 0 &&
                          !formErrors.password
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

                    {formErrors.password && (
                      <div className="text-danger mt-1">
                        {formErrors.password}
                      </div>
                    )}
                    <div className="password-strength mt-2" aria-label={`Password strength ${passwordStrength} of 5`}>
                      {passwordChecks.map((passed, index) => (
                        <span
                          key={index}
                          className={passed ? "strength-segment passed" : "strength-segment"}
                        />
                      ))}
                    </div>
                    <small className="text-muted">
                      {passwordStrength < 3
                        ? "Choose a stronger password"
                        : passwordStrength < 5
                          ? "Good password"
                          : "Strong password"}
                    </small>
                  </Form.Group>





                  <Form.Group className="mt-3">
                    <Form.Label>Confirm Password</Form.Label>

                    <InputGroup>
                      <Form.Control
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your confirm password"
                        name="confirmpassword"
                        value={formValues.confirmpassword}
                        onChange={handleChange}
                        isInvalid={!!formErrors.confirmpassword}
                        isValid={
                          formValues.confirmpassword.length > 0 &&
                          !formErrors.confirmpassword
                        }
                      />

                      <Button
                        type="button"
                        variant="light"
                        className="password-toggle"
                        aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </Button>
                    </InputGroup>

                    {formErrors.confirmpassword && (
                      <div className="text-danger mt-1">
                        {formErrors.confirmpassword}
                      </div>
                    )}
                  </Form.Group>



                  <Form.Group className="mt-3">
                    <Form.Check
                      required
                      label="Agree to terms and conditions"
                      feedback="You must agree before submitting."
                      name="termsAccepted"
                      value={formValues.termsAccepted}
                      checked={formValues.termsAccepted}
                      onChange={handleChange}
                      isInvalid={!!formErrors.termsAccepted}
                      className={getValidationClass("termsAccepted")}
                    />
                  </Form.Group>
                  <Form.Control.Feedback type="invalid">
                    {formErrors.termsAccepted}
                  </Form.Control.Feedback>

                  <Button
                    type="submit"
                    className="mt-4 w-100"
                    variant="primary"
                    disabled={loading || !isFormValid()}
                  >
                    {loading ? (
                      <>
                        <Spinner size="sm" animation="border" className="me-2" />
                        Creating account...
                      </>
                    ) : 'Create account'}
                  </Button>

                  <div className="pt-4 text-center">
                    <span className="text-muted">Already have an account? </span>
                    <Link to="/login">Sign in</Link>
                  </div>

                </Form>
              </Card>

            </Col>
        </Row>

      </Container>
    </>
  )
}

export default Register
