import { createClient } from
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL =
  "https://fuosnasewibwkdnvrcet.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_xwFHRnyQI9QjQPnjbOXzdA_PqS_9N4e";

const REDIRECT_URL =
  "https://alybinomer-sys.github.io/Ping-app-2.0/";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const app = document.getElementById("app");

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function logo() {
  return `
    <img src="./icon.svg" class="app-logo"
      alt="Ping logo">
    <h1 class="brand">PING</h1>
    <p class="tagline">CONNECT. CHAT. PING.</p>
  `;
}

function message(text, type = "error") {
  const element = document.getElementById("message");
  if (!element) return;

  element.textContent = text;
  element.className = "message " + type;
}

function showAuth(mode = "signup", notice = "") {
  const isSignup = mode === "signup";

  app.innerHTML = `
    <section class="auth-page">
      <div class="auth-card">
        ${logo()}

        <h2>${isSignup ? "Create your account" : "Welcome back"}</h2>

        <p class="subheading">
          ${isSignup
            ? "Join the next way to connect."
            : "Sign in to your Ping account."}
        </p>

        <form id="authForm">
          <label>Email address</label>
          <input id="email" type="email"
            placeholder="you@example.com" required
            autocomplete="email">

          <label>Password</label>
          <input id="password" type="password"
            placeholder="Enter your password"
            minlength="8" required
            autocomplete="${isSignup ? "new-password" : "current-password"}">

          <button class="primary-button" type="submit">
            ${isSignup ? "CREATE ACCOUNT" : "SIGN IN"}
          </button>
        </form>

        <p id="message" class="message"></p>

        <p class="switch-text">
          ${isSignup
            ? "Already have an account?"
            : "Don't have an account?"}
          <button class="text-button" id="switchMode">
            ${isSignup ? "Sign in" : "Create account"}
          </button>
        </p>

        <p class="legal">
          By continuing, you agree to use Ping responsibly.
        </p>
      </div>
    </section>
  `;

  if (notice) {
    message(notice, "success");
  }

  document.getElementById("switchMode").onclick = () =>
    showAuth(isSignup ? "login" : "signup");

  document.getElementById("authForm").onsubmit =
    async event => {
      event.preventDefault();

      const email = document.getElementById("email")
        .value.trim().toLowerCase();

      const password =
        document.getElementById("password").value;

      const button = event.submitter;
      button.disabled = true;
      button.textContent = "PLEASE WAIT...";

      try {
        if (isSignup) {
          const { data, error } =
            await supabase.auth.signUp({
              email,
              password,
              options: {
                emailRedirectTo: REDIRECT_URL
              }
            });

          if (error) throw error;

          if (data.session) {
            await continueToProfile(data.user);
            return;
          }

          if (
            data.user &&
            data.user.identities &&
            data.user.identities.length === 0
          ) {
            showAuth(
              "login",
              "If you already have a Ping account, sign in using your email and password."
            );
            return;
          }

          showCheckEmail(email);

        } else {
          const { data, error } =
            await supabase.auth.signInWithPassword({
              email,
              password
            });

          if (error) throw error;

          await continueToProfile(data.user);
        }

      } catch (error) {
        message(error.message);
        button.disabled = false;
        button.textContent = isSignup
          ? "CREATE ACCOUNT"
          : "SIGN IN";
      }
    };
}

function showCheckEmail(email) {
  app.innerHTML = `
    <section class="auth-page">
      <div class="auth-card">
        ${logo()}

        <div class="welcome-icon">✓</div>

        <h2>Check your email</h2>

        <p class="subheading">
          We've requested an email confirmation for:
        </p>

        <p class="email-display">
          <strong>${escapeHTML(email)}</strong>
        </p>

        <p class="email-instructions">
          Open the confirmation link in your email
          to activate your Ping account.
        </p>

        <p class="hint">
          If you don't see the email, check your spam
          or junk folder.
        </p>

        <button class="primary-button" id="backToLogin">
          BACK TO SIGN IN
        </button>

        <p id="message" class="message"></p>
      </div>
    </section>
  `;

  document.getElementById("backToLogin").onclick = () =>
    showAuth("login");
}

async function continueToProfile(user) {
  const { data, error } = await supabase
    .from("ping_profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;

  if (data) {
    showWelcome(data.display_name);
  } else {
    showProfileSetup();
  }
}

function showProfileSetup() {
  app.innerHTML = `
    <section class="auth-page">
      <div class="auth-card">
        ${logo()}

        <h2>Set up your profile</h2>
        <p class="subheading">
          Let's get your Ping profile ready.
        </p>

        <form id="profileForm">
          <label>Display name</label>
          <input id="displayName" type="text"
            placeholder="Your name" maxlength="40" required>

          <label>Username</label>
          <input id="username" type="text"
            placeholder="your_username"
            minlength="3" maxlength="20" required>

          <p class="hint">
            Use 3–20 lowercase letters, numbers or underscores.
          </p>

          <label>Profile picture URL (optional)</label>
          <input id="avatarUrl" type="url"
            placeholder="https://example.com/photo.jpg">

          <button class="primary-button" type="submit">
            FINISH SETUP
          </button>
        </form>

        <p id="message" class="message"></p>
      </div>
    </section>
  `;

  document.getElementById("profileForm").onsubmit =
    async event => {
      event.preventDefault();

      const displayName =
        document.getElementById("displayName")
          .value.trim();

      const username =
        document.getElementById("username")
          .value.trim().toLowerCase();

      const avatarUrl =
        document.getElementById("avatarUrl")
          .value.trim() || null;

      if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        message(
          "Username must be 3–20 characters using letters, numbers or underscores."
        );
        return;
      }

      const button = event.submitter;
      button.disabled = true;
      button.textContent = "SAVING...";

      try {
        const { data: { user }, error: userError } =
          await supabase.auth.getUser();

        if (userError) throw userError;
        if (!user) throw new Error("Please sign in again.");

        const { error } = await supabase
          .from("ping_profiles")
          .insert({
            id: user.id,
            display_name: displayName,
            username,
            avatar_url: avatarUrl
          });

        if (error) throw error;

        showWelcome(displayName);

      } catch (error) {
        message(error.message);
        button.disabled = false;
        button.textContent = "FINISH SETUP";
      }
    };
}

function showWelcome(name) {
  app.innerHTML = `
    <section class="welcome-page">
      <div class="welcome-card">
        ${logo()}

        <div class="welcome-icon">✓</div>

        <h2>Welcome, ${escapeHTML(name)}!</h2>

        <h3>Ping is coming soon!</h3>

        <p>
          Your account is ready.
          We're working hard to bring you something special.
        </p>

        <div class="coming-soon">
          <span></span>
          STAY TUNED
        </div>

        <p id="message" class="message"></p>

        <button class="text-button" id="logoutButton">
          LOG OUT
        </button>
      </div>
    </section>
  `;

  document.getElementById("logoutButton").onclick =
    async () => {
      const button =
        document.getElementById("logoutButton");

      button.disabled = true;
      button.textContent = "SIGNING OUT...";

      try {
        const { error } =
          await supabase.auth.signOut();

        if (error) throw error;

        showAuth("login");

      } catch (error) {
        message(error.message);
        button.disabled = false;
        button.textContent = "LOG OUT";
      }
    };
}

async function startApp() {
  app.innerHTML = `
    <section class="auth-page">
      <div class="auth-card">
        ${logo()}
        <p class="subheading">Loading Ping...</p>
      </div>
    </section>
  `;

  try {
    const { data: { session }, error } =
      await supabase.auth.getSession();

    if (error) throw error;

    if (session) {
      await continueToProfile(session.user);
    } else {
      showAuth("signup");
    }

  } catch (error) {
    app.innerHTML = `
      <section class="auth-page">
        <div class="auth-card">
          ${logo()}
          <p class="message error">
            ${escapeHTML(error.message)}
          </p>
          <button class="primary-button"
            onclick="location.reload()">
            TRY AGAIN
          </button>
        </div>
      </section>
    `;
  }
}

startApp();
