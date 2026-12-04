import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import {
  Link,
  useParams,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  Input,
  PasswordInput,
  Toggle,
} from "../../../shared/components/forms/Fields";

import API from "../../../services/http";
import { clearSession, setUser, message, type SessionUser } from "../session";
function emailError(email: string) {
  if (!email.trim()) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    return "Enter a valid email address.";
}

function passwordError(password: string) {
  if (!password) return "Enter a new password.";
  if (
    password.length < 8 ||
    !/[A-Za-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    return "Use at least 8 characters, including a letter and a number.";
  }
}

export function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const invalidEmail = emailError(email);
  const invalidPassword = password.trim() ? undefined : "Enter your password.";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (invalidEmail || invalidPassword || busy) return;
    const remember = new FormData(event.currentTarget).has("remember");
    setBusy(true);
    setNotice("");
    try {
      const { data } = await API.post<{ user: SessionUser; token: string }>(
        "/auth/login",
        { email, password },
      );
      clearSession();
      (remember ? localStorage : sessionStorage).setItem(
        "mdms.token",
        data.token,
      );
      setUser(data.user);
      const next = query.get("next");
      navigate(
        next?.startsWith("/" + data.user.area + "/")
          ? next
          : "/" + data.user.area + "/dashboard",
        { replace: true },
      );
    } catch (error) {
      setNotice(message(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Sign in</h1>
      <form className="md-stack" noValidate onSubmit={submit}>
        <Input
          label="Email address"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={submitted ? invalidEmail : undefined}
        />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={submitted ? invalidPassword : undefined}
        />
        <div className="md-actions md-between">
          <Toggle name="remember" label="Remember me" />
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        <button className="md-button" type="submit" disabled={busy}>
          Sign in
        </button>
        {notice && <p role="alert">{notice}</p>}
      </form>
    </>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [destination, setDestination] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const error = emailError(email);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (error || busy) return;
    setBusy(true);
    try {
      await API.post("/auth/forgot", { email });
      setDestination(email.trim());
    } catch (e) {
      setNotice(message(e));
    } finally {
      setBusy(false);
    }
  }

  if (destination) {
    return (
      <>
        <h1>Check your email</h1>
        <p>
          If an active account matches {destination}, its reset link is in the
          local training mailbox.
        </p>
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await API.post("/auth/forgot", { email });
              setNotice("Reset link requested.");
            } catch (error) {
              setNotice(message(error));
            } finally {
              setBusy(false);
            }
          }}
        >
          Resend
        </button>
        <p role="status">{notice}</p>
        <Link to="/dev/mailbox">Open training mailbox</Link>
        <Link to="/login">Back to login</Link>
      </>
    );
  }

  return (
    <>
      <h1>Forgot password</h1>
      <p>Enter your email to request a password reset.</p>
      <form className="md-stack" noValidate onSubmit={submit}>
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={submitted ? error : undefined}
        />
        <button className="md-button" type="submit" disabled={busy}>
          Send reset link
        </button>
        {notice && <p role="alert">{notice}</p>}
      </form>
      <Link to="/login">Back to login</Link>
    </>
  );
}

function ResetForm() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { token } = useParams();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [linkError, setLinkError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    API.post(
      "/auth/reset-check",
      { token },
      { signal: controller.signal },
    ).catch((error) => {
      if (!controller.signal.aborted) setLinkError(message(error));
    });
    return () => controller.abort();
  }, [token]);
  const error = passwordError(password);
  const mismatch = !confirmation
    ? "Confirm your password."
    : confirmation !== password
      ? "Passwords must match."
      : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (error || mismatch || busy) return;
    setBusy(true);
    try {
      await API.post("/auth/reset", { token, password });
      clearSession();
      navigate("/login", { replace: true });
    } catch (e) {
      setNotice(message(e));
    } finally {
      setBusy(false);
    }
  }
  if (linkError)
    return (
      <>
        <h1>Reset password</h1>
        <p role="alert">{linkError}</p>
        <Link to="/forgot-password">Request another link</Link>
      </>
    );
  return (
    <>
      <h1>Reset password</h1>
      <form className="md-stack" noValidate onSubmit={submit}>
        <PasswordInput
          label="New password"
          autoComplete="new-password"
          required
          value={password}
          hint="Use at least 8 characters, including a letter and a number."
          error={submitted ? error : undefined}
          onChange={(event) => setPassword(event.target.value)}
        />
        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          required
          value={confirmation}
          error={submitted ? mismatch : undefined}
          onChange={(event) => setConfirmation(event.target.value)}
        />
        <button className="md-button" type="submit" disabled={busy}>
          Update password
        </button>
        {notice && <p role="alert">{notice}</p>}
      </form>
      <Link to="/login">Back to login</Link>
    </>
  );
}

export function ResetPassword() {
  const { token } = useParams();
  return <ResetForm key={token} />;
}
