const TOKEN_KEY = 'velvet_jwt_token';

const tabs = document.querySelectorAll('.tab');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const feedback = document.getElementById('feedback');
const guestState = document.getElementById('guestState');
const sessionState = document.getElementById('sessionState');
const logoutBtn = document.getElementById('logoutBtn');
const verifyBtn = document.getElementById('verifyBtn');
const serverStatus = document.getElementById('serverStatus');
const storageLabel = document.getElementById('storageLabel');

function setFeedback(message, isError = false) {
    feedback.textContent = message;
    feedback.className = `feedback ${isError ? 'err' : 'ok'}`;
}

function decodeJwtPayload(token) {
    try {
        const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(base64));
    } catch {
        return { error: 'Unable to decode payload' };
    }
}

function renderSession() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
        guestState.classList.remove('hidden');
        sessionState.classList.add('hidden');
        logoutBtn.classList.add('hidden');
        return;
    }

    const payload = decodeJwtPayload(token);
    document.getElementById('sessionUser').textContent = payload.username || 'Authenticated User';
    document.getElementById('sessionEmail').textContent = payload.email || '';
    document.getElementById('rawToken').textContent = token;
    document.getElementById('decodedPayload').textContent = JSON.stringify(payload, null, 2);

    guestState.classList.add('hidden');
    sessionState.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
}

async function checkHealth() {
    try {
        const res = await fetch('/api/health');
        if (!res.ok) throw new Error();
        const data = await res.json();
        serverStatus.classList.add('online');
        storageLabel.textContent = `API Online · ${data.storageMode}`;
    } catch {
        storageLabel.textContent = 'Static Preview (Run npm start locally)';
    }
}

tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
        tabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        const mode = tab.dataset.tab;
        loginForm.classList.toggle('hidden', mode !== 'login');
        registerForm.classList.toggle('hidden', mode !== 'register');
        setFeedback('');
    });
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: document.getElementById('loginEmail').value,
                password: document.getElementById('loginPassword').value
            })
        });
        const data = await res.json();
        if (!res.ok) return setFeedback(data.error || 'Login failed.', true);

        localStorage.setItem(TOKEN_KEY, data.token);
        setFeedback('Signed in! JWT stored in localStorage.');
        renderSession();
    } catch {
        setFeedback('Backend unreachable. Start server with "npm start".', true);
    }
});

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: document.getElementById('regUsername').value,
                email: document.getElementById('regEmail').value,
                password: document.getElementById('regPassword').value
            })
        });
        const data = await res.json();
        if (!res.ok) return setFeedback(data.error || 'Registration failed.', true);

        localStorage.setItem(TOKEN_KEY, data.token);
        setFeedback('Account created! JWT issued and stored.');
        renderSession();
    } catch {
        setFeedback('Backend unreachable. Start server with "npm start".', true);
    }
});

verifyBtn.addEventListener('click', async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    try {
        const res = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (!res.ok) {
            localStorage.removeItem(TOKEN_KEY);
            renderSession();
            return setFeedback(data.error || 'Verification failed.', true);
        }
        setFeedback(`Verified /api/auth/me for ${data.user.username}.`);
    } catch {
        setFeedback('Backend unreachable.', true);
    }
});

logoutBtn.addEventListener('click', async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
        try {
            await fetch('/api/auth/logout', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch {
            // Clear local token even if server is offline
        }
    }
    localStorage.removeItem(TOKEN_KEY);
    renderSession();
    setFeedback('Logged out and JWT revoked.');
});

checkHealth();
renderSession();
