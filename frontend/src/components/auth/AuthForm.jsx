import React, { useRef, useState } from "react";
import { Button } from "../ui/Button";
import { TabSwitch } from "../ui/TabSwitch";

const MODES = [
  ["login", "Logowanie"],
  ["register", "Rejestracja"],
];

/**
 * Reusable authentication form supporting both login and registration.
 * Submits only when the user explicitly clicks the submit button.
 *
 * @param {{
 *   mode: "login" | "register",
 *   onModeChange: (m: "login" | "register") => void,
 *   hint?: string,
 *   busy: boolean,
 *   onSubmit: (payload: { mode: "login" | "register", email: string, password: string }) => void,
 * }} props
 */
export function AuthForm({ mode, onModeChange, hint, busy, onSubmit }) {
  const formRef = useRef(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState("");

  function handleModeChange(next) {
    setLocalError("");
    onModeChange(next);
  }

  function handleButtonClick() {
    setLocalError("");
    const form = formRef.current;
    if (form && !form.reportValidity()) {
      return;
    }
    const emailValue = (email || form?.elements?.email?.value || "").trim();
    const passwordValue = password || form?.elements?.password?.value || "";
    const confirmValue =
      confirmPassword || form?.elements?.confirmPassword?.value || "";

    if (mode === "register" && passwordValue !== confirmValue) {
      setLocalError("Hasła muszą być takie same.");
      return;
    }
    onSubmit({ mode, email: emailValue, password: passwordValue });
  }

  return (
    <div className="authform">
      {hint && <p className="authhint">{hint}</p>}

      <div className="authswitch">
        <TabSwitch tabs={MODES} active={mode} onChange={handleModeChange} />
      </div>

      <form ref={formRef} onSubmit={(e) => e.preventDefault()}>
        {localError && <p role="alert">{localError}</p>}

        <label>
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            maxLength={120}
            placeholder="jan@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label>
          Hasło
          <input
            name="password"
            type="password"
            required
            minLength={6}
            maxLength={128}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder={mode === "register" ? "Min. 6 znaków" : ""}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {mode === "register" && (
          <label>
            Powtórz hasło
            <input
              name="confirmPassword"
              type="password"
              required
              minLength={6}
              maxLength={128}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>
        )}

        <Button
          type="button"
          variant="primary"
          disabled={busy}
          onClick={handleButtonClick}
        >
          {mode === "login" ? "Zaloguj się" : "Załóż konto"}
        </Button>
      </form>
    </div>
  );
}
