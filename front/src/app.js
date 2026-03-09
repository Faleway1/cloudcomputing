const backend = window.__APP_CONFIG__.BACKEND_URL;
const tokenKey = 'quizzy_token';

const authStatus = document.getElementById('auth-status');
const pollCard = document.getElementById('poll-card');
const questionEl = document.getElementById('question');
const choicesEl = document.getElementById('choices');
const remainingEl = document.getElementById('remaining');
const totalVotesEl = document.getElementById('total-votes');
const resultsEl = document.getElementById('results');

let token = localStorage.getItem(tokenKey);
let pickedChoiceId = Number(new URLSearchParams(window.location.search).get('choiceId')) || null;

function authHeaders() {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

async function request(path, options = {}) {
  const response = await fetch(`${backend}${path}`, options);
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ error: 'request failed' }));
    throw new Error(errorBody.error || 'request failed');
  }
  return response;
}

async function handleAuth(path) {
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  try {
    const response = await request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();
    token = data.token;
    localStorage.setItem(tokenKey, token);
    authStatus.textContent = 'Authentifié ✅';
    await loadConfig();
    await refreshResults();
    if (pickedChoiceId) {
      await vote(pickedChoiceId);
      pickedChoiceId = null;
    }
  } catch (error) {
    authStatus.textContent = error.message;
  }
}

async function vote(choiceId) {
  await request('/vote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ choiceId, userToken: token })
  });
  await refreshResults();
}

async function loadConfig() {
  const response = await request('/config', { headers: authHeaders() });
  const data = await response.json();
  pollCard.style.display = 'block';
  questionEl.textContent = data.question;

  const voteEndDate = new Date(data.voteEndsAt);
  setInterval(() => {
    const diff = voteEndDate.getTime() - Date.now();
    if (diff <= 0) {
      remainingEl.textContent = 'Sondage terminé';
      return;
    }
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    remainingEl.textContent = `${minutes}m ${seconds}s`;
  }, 1000);

  choicesEl.innerHTML = '';
  data.choices.forEach((choice) => {
    const card = document.createElement('div');
    card.className = 'choice';
    card.innerHTML = `
      <img src="${backend}${choice.qrCodeUrl}" alt="QR ${choice.label}" />
      <p>${choice.label}</p>
      <button data-choice="${choice.id}">Voter</button>
    `;
    card.querySelector('button').addEventListener('click', () => vote(choice.id).catch((error) => {
      authStatus.textContent = error.message;
    }));
    choicesEl.appendChild(card);
  });
}

async function refreshResults() {
  const response = await request('/results', { headers: authHeaders() });
  const data = await response.json();
  totalVotesEl.textContent = data.totalVotes;
  resultsEl.innerHTML = data.results.map((row) => `<li>${row.label}: ${row.count}</li>`).join('');
}

document.getElementById('register').addEventListener('click', () => handleAuth('/auth/register'));
document.getElementById('login').addEventListener('click', () => handleAuth('/auth/login'));

if (token) {
  loadConfig().then(refreshResults);
  setInterval(() => refreshResults().catch(() => {}), 5000);
}
