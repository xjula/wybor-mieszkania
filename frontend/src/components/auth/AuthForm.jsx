import React, { useState } from "react";
import { Button } from "../ui/Button";
import { TabSwitch } from "../ui/TabSwitch";

const MODES = [
  ["login", "Logowanie"],
  ["register", "Rejestracja"],
];

/**
 * Reusable authentication form supporting both login and registration.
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState("");

  function handleModeChange(next) {
    setLocalError("");
    onModeChange(next);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setLocalError("");
    if (mode === "register" && password !== confirmPassword) {
      setLocalError("Hasła muszą być takie same.");
      return;
    }
    onSubmit({ mode, email: email.trim(), password });
  }

  return (
    <form onSubmit={handleSubmit} className="authform">
      {hint && <p className="authhint">{hint}</p>}

      <div className="authswitch">
        <TabSwitch tabs={MODES} active={mode} onChange={handleModeChange} />
      </div>

      {localError && <p role="alert">{localError}</p>}

      <label>
        Email
        <input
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

      <Button variant="primary" disabled={busy}>
        {mode === "login" ? "Zaloguj się" : "Załóż konto"}
      </Button>
    </form>
  );
}
