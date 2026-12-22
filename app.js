import { createClient } from
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://fuosnasewibwkdnvrcet.supabase.co";

const SUPABASE_KEY = "sb_publishable_xwFHRnyQI9QjQPnjbOXzdA_PqS_9N4e";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const app = document.getElementById("app");

let otpTimer;
let resendTimer;
let remainingSeconds = 300;
let resendSeconds = 30;
let currentEmail = "";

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

function stopTimers() {
  clearInterval(otpTimer);
  clearInterval(resendTimer);
}

function showAuth(mode = "signup") {
  stopTimers();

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
          ${isSignup ? `
            <label>Email address</label>
            <input id="email" type="email"
              placeholder="you@example.com" required
              autocomplete="email">
          ` : `
            <label>Email address</label>
            <input id="email" type="email"
              placeholder="you@example.com" required
              autocomplete="email">
          `}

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

  document.getElementById("switchMode").onclick = () =>
    showAuth(isSignup ? "login" : "signup");

  document.getElementById("authForm").onsubmit = async event => {
    event.preventDefault();

    const email = document.getElementById("email")
      .value.trim().toLowerCase();

    const password = document.getElementById("password").value;

    const button = event.submitter;
    button.disabled = true;
    button.textContent = "PLEASE WAIT...";

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password
        });

        if (error) throw error;

        if (data.session) {
          await showProfileSetup();
        } else {
          currentEmail = email;
          showOTP();
        }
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

function showOTP() {
  stopTimers();

  remainingSeconds = 300;
  resendSeconds = 30;

  app.innerHTML = `
    <section class="auth-page">
      <div class="auth-card otp-card">
        ${logo()}

        <h2>Verify your email</h2>

        <p class="subheading">
          We sent a six-digit verification code to
          <strong>${escapeHTML(currentEmail)}</strong>.
        </p>

        <form id="otpForm">
          <div class="otp-boxes">
            ${Array.from({ length: 6 }, (_, i) => `
              <input
                class="otp-input"
                type="text"
                inputmode="numeric"
                pattern="[0-9]*"
                maxlength="1"
                autocomplete="${i === 0 ? "one-time-code" : "off"}"
                aria-label="Verification digit ${i + 1}"
                ${i === 0 ? "autofocus" : ""}
              >
            `).join("")}
          </div>

          <p id="message" class="message"></p>

          <p class="timer-text">
            Code expires in <strong id="countdown">05:00</strong>
          </p>

          <button class="primary-button" type="submit">
            VERIFY CODE
          </button>
        </form>

        <p class="switch-text">
          Didn't receive a code?
          <button class="text-button" id="resendButton"
            disabled>
            Resend code (30s)
          </button>
        </p>

        <button class="text-button" id="backButton">
          Back to sign up
        </button>
      </div>
    </section>
  `;

  const boxes = [...document.querySelectorAll(".otp-input")];

  boxes[0].focus();

  boxes.forEach((box, index) => {
    box.addEventListener("input", () => {
      box.value = box.value.replace(/\D/g, "").slice(-1);

      if (box.value && index < 5) {
        boxes[index + 1].focus();
      }
    });

    box.addEventListener("keydown", event => {
      if (event.key === "Backspace" &&
          !box.value && index > 0) {
        boxes[index - 1].focus();
      }

      if (event.key === "ArrowLeft" && index > 0) {
        boxes[index - 1].focus();
      }

      if (event.key === "ArrowRight" && index < 5) {
        boxes[index + 1].focus();
      }
    });

    box.addEventListener("paste", event => {
      event.preventDefault();

      const pasted = event.clipboardData
        .getData("text")
        .replace(/\D/g, "")
        .slice(0, 6);

      pasted.split("").forEach((digit, i) => {
        boxes[i].value = digit;
      });

      boxes[Math.min(pasted.length, 5)].focus();
    });
  });

  document.getElementById("otpForm").onsubmit =
    async event => {
      event.preventDefault();

      const token = boxes.map(box => box.value).join("");

      if (!/^\d{6}$/.test(token)) {
        message("Please enter all six digits.");
        return;
      }

      const button = event.submitter;
      button.disabled = true;
      button.textContent = "VERIFYING...";

      try {
        const { data, error } =
          await supabase.auth.verifyOtp({
            email: currentEmail,
            token,
            type: "signup"
          });

        if (error) throw error;

        stopTimers();
        await continueToProfile(data.user);
      } catch (error) {
        message(error.message);
        button.disabled = false;
        button.textContent = "VERIFY CODE";
      }
    };

  document.getElementById("resendButton").onclick =
    async () => {
      const button = document.getElementById("resendButton");
      button.disabled = true;
      button.textContent = "SENDING...";

      try {
        const { error } = await supabase.auth.resend({
          type: "signup",
          email: currentEmail
        });

        if (error) throw error;

        remainingSeconds = 300;
        message("A new code has been sent.", "success");
        startCountdown();
      } catch (error) {
        message(error.message);
        button.disabled = false;
        button.textContent = "Try again";
      }
    };

  document.getElementById("backButton").onclick =
    () => showAuth("signup");

  startCountdown();
}

function startCountdown() {
  clearInterval(otpTimer);
  clearInterval(resendTimer);

  otpTimer = setInterval(() => {
    remainingSeconds--;

    const countdown = document.getElementById("countdown");

    if (!countdown) {
      clearInterval(otpTimer);
      return;
    }

    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    countdown.textContent =
      `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    if (remainingSeconds <= 0) {
      clearInterval(otpTimer);
      message("Your code may have expired. Request a new one.");
    }
  }, 1000);

  const resendButton = document.getElementById("resendButton");

  resendButton.disabled = true;
  resendSeconds = 30;

  resendTimer = setInterval(() => {
    resendSeconds--;

    if (!document.getElementById("resendButton")) {
      clearInterval(resendTimer);
      return;
    }

    if (resendSeconds <= 0) {
      clearInterval(resendTimer);
      resendButton.disabled = false;
      resendButton.textContent = "Resend code";
    } else {
      resendButton.textContent =
        `Resend code (${resendSeconds}s)`;
    }
  }, 1000);
}

async function continueToProfile(user) {
  const { data, error } = await supabase
    .from("ping_profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw error;
  }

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
        message("Username must be 3–20 characters using letters, numbers or underscores.");
        return;
      }

      const button = event.submitter;
      button.disabled = true;
      button.textContent = "SAVING...";

      try {
        const { data: { user } } =
          await supabase.auth.getUser();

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
      </div>
    </section>
  `;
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
