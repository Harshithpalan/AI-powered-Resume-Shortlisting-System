const firebaseConfig = {
    apiKey: "AIzaSyCWuoFgQzKw2MA_67HtheWZ_ElvjqQEfUs",
    authDomain: "ai-resume-shortlisting.firebaseapp.com",
    projectId: "ai-resume-shortlisting",
    storageBucket: "ai-resume-shortlisting.firebasestorage.app",
    messagingSenderId: "16121746966",
    appId: "1:16121746966:web:0ce2eb4ba221d3af56c737"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

const API_BASE = "http://127.0.0.1:3000/api";
let currentChart = null;
let isLoginMode = true;

// UI Elements
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('auth-title');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const authToggle = document.getElementById('auth-toggle');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');

const shortlistForm = document.getElementById('shortlist-form');
const resumeInput = document.getElementById('resume-input');
const dropZone = document.getElementById('drop-zone');
const uploadStatus = document.getElementById('upload-status');
const fileCount = document.getElementById('file-count');
const analyzeBtn = document.getElementById('analyze-btn');
const resultsPlaceholder = document.getElementById('results-placeholder');
const resultsTableContainer = document.getElementById('results-table-container');
const resultsBody = document.getElementById('results-body');
const downloadReportBtn = document.getElementById('download-report');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');
const userDisplay = document.getElementById('user-display');
const scanningLine = document.getElementById('scanning-line');

// 3D Tilt Effect
function applyTilt() {
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = (y - centerY) / 25;
            const rotateY = -(x - centerX) / 25;

            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg)`;
        });
    });

    const magneticBtns = document.querySelectorAll('.btn:not(.btn-outline)');
    magneticBtns.forEach(btn => {
        btn.addEventListener('mousemove', (e) => {
            const rect = btn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            btn.style.transform = `translate(${x * 0.2}px, ${y * 0.3}px) scale(1.05)`;
        });
        btn.addEventListener('mouseleave', () => {
            btn.style.transform = `translate(0px, 0px) scale(1)`;
        });
    });
}

// Star Field Generation
function createStars() {
    const container = document.getElementById('particles');
    const starCount = 80;

    for (let i = 0; i < starCount; i++) {
        const s = document.createElement('div');
        s.className = 'particle';

        const size = Math.random() * 2.5 + 0.5;
        const duration = Math.random() * 3 + 2;
        const delay = Math.random() * 5;
        const left = Math.random() * 100;
        const top = Math.random() * 100;

        s.style.width = `${size}px`;
        s.style.height = `${size}px`;
        s.style.left = `${left}%`;
        s.style.top = `${top}%`;
        s.style.setProperty('--duration', `${duration}s`);
        s.style.animationDelay = `${delay}s`;

        container.appendChild(s);
    }
}

// Initialize Visuals
createStars();
setTimeout(applyTilt, 500); // Small delay to ensure cards are rendered

// Auth Toggle Logic
authToggle.addEventListener('click', (e) => {
    e.preventDefault();
    isLoginMode = !isLoginMode;
    authTitle.textContent = isLoginMode ? "HR Admin Login" : "HR Admin Sign Up";
    authSubmitBtn.textContent = isLoginMode ? "Sign In" : "Sign Up";
    authToggle.textContent = isLoginMode ? "Don't have an account? Sign Up" : "Already have an account? Login";
    loginError.classList.add('hidden');
});

// Auth State Observer
auth.onAuthStateChanged((user) => {
    if (user) {
        loginScreen.classList.add('hidden');
        dashboardScreen.classList.remove('hidden');
        userDisplay.textContent = `Logged in as: ${user.email}`;
        setTimeout(applyTilt, 100); // Re-apply for dashboard cards
    } else {
        loginScreen.classList.remove('hidden');
        dashboardScreen.classList.add('hidden');
    }
});

// Auth Form Logic
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailInput.value;
    const password = passwordInput.value;
    loginError.classList.add('hidden');

    try {
        if (isLoginMode) {
            await auth.signInWithEmailAndPassword(email, password);
        } else {
            await auth.createUserWithEmailAndPassword(email, password);
            alert("Digital Signature Verified. Welcome aboard.");
        }
    } catch (err) {
        loginError.textContent = err.message;
        loginError.classList.remove('hidden');
    }
});

logoutBtn.addEventListener('click', () => {
    auth.signOut();
});

// File Upload Logic
dropZone.addEventListener('click', () => resumeInput.click());

resumeInput.addEventListener('change', () => {
    const count = resumeInput.files.length;
    fileCount.textContent = count > 0 ? `${count} Files Staged` : "";
    uploadStatus.textContent = count > 0 ? "Protocols Ready" : "Deploy Resumes";
});

// Analysis Logic
shortlistForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const jobDescription = document.getElementById('job-desc').value;
    const files = resumeInput.files;

    if (files.length === 0) {
        alert("Selection Required: Please stage at least one profile.");
        return;
    }

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Processing AI Scan...";
    scanningLine.style.display = 'block';

    const formData = new FormData();
    formData.append('job_description', jobDescription);
    formData.append('user_email', auth.currentUser ? auth.currentUser.email : 'unknown');
    for (let i = 0; i < files.length; i++) {
        formData.append('resumes', files[i]);
    }

    try {
        const response = await fetch(`${API_BASE}/process-resumes`, {
            method: 'POST',
            body: formData
        });
        const data = await response.json();

        if (data.results) {
            renderResults(data.results);
            downloadReportBtn.href = `${API_BASE.replace('/api', '')}${data.report_url}`;
            downloadReportBtn.classList.remove('hidden');
        } else {
            alert(data.error || "Neural Link Failure: Scan Aborted.");
        }
    } catch (err) {
        alert("Connection Error. Ensure Neural Backend is Online.");
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = "Execute Precision Scan";
        scanningLine.style.display = 'none';
    }
});

function renderResults(results) {
    resultsPlaceholder.classList.add('hidden');
    resultsTableContainer.classList.remove('hidden');
    resultsBody.innerHTML = '';

    results.forEach(res => {
        const tr = document.createElement('tr');
        const badgeClass = res.bert_score > 70 ? 'badge-high' : (res.bert_score > 40 ? 'badge-mid' : 'badge-low');

        tr.innerHTML = `
            <td style="font-weight: 700; color: #fff; font-size: 1rem;">${res.name}</td>
            <td><span class="status-badge ${badgeClass}"><div style="width: 6px; height: 6px; border-radius: 50%; background: currentColor;"></div>${res.bert_score}%</span></td>
            <td><span style="color: var(--text-muted); font-weight: 600;">${res.tfidf_score}%</span></td>
            <td>
                ${res.matched_skills.map(s => `<span class="skill-tag skill-matched">${s}</span>`).join('')}
                ${res.missing_skills.slice(0, 3).map(s => `<span class="skill-tag skill-missing">${s}</span>`).join('')}
                ${res.missing_skills.length > 3 ? `<span style="font-size: 0.75rem; color: var(--text-muted); margin-left: 0.8rem; font-weight: 700;">+${res.missing_skills.length - 3}</span>` : ''}
            </td>
        `;
        resultsBody.appendChild(tr);
    });

    updateChart(results);
}

function updateChart(results) {
    const ctx = document.getElementById('performance-chart').getContext('2d');

    if (currentChart) {
        currentChart.destroy();
    }

    const labels = results.map(r => r.name.length > 15 ? r.name.substring(0, 12) + '...' : r.name);
    const bertScores = results.map(r => r.bert_score);
    const tfidfScores = results.map(r => r.tfidf_score);

    const gradientBERT = ctx.createLinearGradient(0, 0, 0, 400);
    gradientBERT.addColorStop(0, 'rgba(99, 102, 241, 0.9)');
    gradientBERT.addColorStop(1, 'rgba(99, 102, 241, 0.1)');

    const gradientTFIDF = ctx.createLinearGradient(0, 0, 0, 400);
    gradientTFIDF.addColorStop(0, 'rgba(6, 182, 212, 0.7)');
    gradientTFIDF.addColorStop(1, 'rgba(6, 182, 212, 0)');

    currentChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Match Accuracy (BERT)',
                    data: bertScores,
                    backgroundColor: gradientBERT,
                    borderColor: '#818cf8',
                    borderWidth: 2,
                    borderRadius: 12,
                    hoverBackgroundColor: '#818cf8'
                },
                {
                    label: 'Density Index (TF-IDF)',
                    data: tfidfScores,
                    backgroundColor: gradientTFIDF,
                    borderColor: '#06b6d4',
                    borderWidth: 2,
                    borderRadius: 12,
                    hoverBackgroundColor: '#06b6d4'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    grid: { color: 'rgba(255, 255, 255, 0.03)', drawBorder: false },
                    ticks: { color: '#64748b', font: { family: 'Outfit', size: 11, weight: '600' } }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#64748b', font: { family: 'Outfit', size: 11, weight: '600' } }
                }
            },
            plugins: {
                legend: {
                    position: 'top',
                    labels: { color: '#f8fafc', font: { family: 'Outfit', size: 13, weight: '700' }, padding: 30, usePointStyle: true, pointStyle: 'circle' }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleFont: { family: 'Outfit', size: 14, weight: '700' },
                    bodyFont: { family: 'Outfit', size: 13 },
                    padding: 16,
                    cornerRadius: 12,
                    displayColors: true,
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1
                }
            }
        }
    });
}
