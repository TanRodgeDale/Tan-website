const profiles = new Map([
    ['ari', { name: 'Ari Reyes', sampleDaysAgo: [1, 3] }],
    ['niko', { name: 'Niko Santos', sampleDaysAgo: [2] }]
]);
const sessionKey = 'slimgym.demo.member';
const monthlyFee = 1000;
const rewardPerVisit = 50;
const monthlyRewardCap = 500;
const gymDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila', dateStyle: 'short' });
const pesos = new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0
});

const signInForm = document.querySelector('#member-sign-in');
const profileSelect = document.querySelector('#demo-member');
const dashboard = document.querySelector('#member-dashboard');
const memberName = document.querySelector('#member-name');
const balance = document.querySelector('#reward-balance');
const netCost = document.querySelector('#member-net-cost');
const visitList = document.querySelector('#member-visits');
const status = document.querySelector('#member-status');

for (const [id, profile] of profiles) {
    profileSelect.add(new Option(profile.name, id));
}

function visitsKey(member) {
    return `slimgym.demo.visits.${member}`;
}

function loadVisits(member) {
    const saved = localStorage.getItem(visitsKey(member));
    if (saved !== null) {
        return JSON.parse(saved);
    }

    const visits = profiles.get(member).sampleDaysAgo.map(days =>
        gymDate.format(Date.now() - days * 86_400_000)
    );
    localStorage.setItem(visitsKey(member), JSON.stringify(visits));
    return visits;
}

function showDashboard(member, visits) {
    const month = gymDate.format(Date.now()).slice(0, 7);
    const eligibleDays = new Set(visits.filter(date => date.startsWith(month)));
    const cashBack = Math.min(eligibleDays.size * rewardPerVisit, monthlyRewardCap);

    memberName.textContent = profiles.get(member).name;
    balance.textContent = pesos.format(cashBack);
    netCost.textContent = pesos.format(monthlyFee - cashBack);
    visitList.replaceChildren();
    for (const visit of [...new Set(visits)].sort().reverse()) {
        const item = document.createElement('li');
        item.textContent = visit;
        visitList.append(item);
    }

    signInForm.hidden = true;
    dashboard.hidden = false;
}

signInForm.addEventListener('submit', event => {
    event.preventDefault();
    const member = profileSelect.value;
    if (!profiles.has(member)) {
        return;
    }

    try {
        const visits = loadVisits(member);
        sessionStorage.setItem(sessionKey, member);
        showDashboard(member, visits);
        status.textContent = '';
        memberName.focus();
    } catch {
        status.textContent = 'Sign-in failed. Allow browser storage and try again.';
    }
});

document.querySelector('#member-sign-out').addEventListener('click', () => {
    try {
        sessionStorage.removeItem(sessionKey);
        dashboard.hidden = true;
        memberName.textContent = '';
        balance.textContent = '';
        netCost.textContent = '';
        visitList.replaceChildren();
        signInForm.reset();
        signInForm.hidden = false;
        status.textContent = 'Signed out.';
        profileSelect.focus();
    } catch {
        status.textContent = 'Unable to sign out. Allow browser storage and try again.';
    }
});

document.querySelector('#member-check-in').addEventListener('click', () => {
    try {
        const member = sessionStorage.getItem(sessionKey);
        if (!profiles.has(member)) {
            status.textContent = 'Sign in to record a demo visit.';
            return;
        }

        const today = gymDate.format(Date.now());
        const visits = loadVisits(member);
        if (visits.includes(today)) {
            showDashboard(member, visits);
            status.textContent = 'Today’s demo visit is already recorded.';
            return;
        }

        visits.push(today);
        localStorage.setItem(visitsKey(member), JSON.stringify(visits));
        showDashboard(member, visits);
        status.textContent = 'Demo visit recorded.';
    } catch {
        status.textContent = 'Unable to save this visit. Allow browser storage and try again.';
    }
});

signInForm.hidden = false;
try {
    const member = sessionStorage.getItem(sessionKey);
    if (profiles.has(member)) {
        showDashboard(member, loadVisits(member));
    }
} catch {
    status.textContent = 'Unable to load the demo session. Allow browser storage and try again.';
}
