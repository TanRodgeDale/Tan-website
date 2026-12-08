const seededProfiles = [
    ['ari', { name: 'Ari Reyes', sampleDaysAgo: [1, 3] }],
    ['niko', { name: 'Niko Santos', sampleDaysAgo: [2] }]
];
const profiles = new Map(seededProfiles);
const sessionKey = 'slimgym.demo.member';
const classSchedule = [
    { id: 'strength', name: 'Beginner Strength', weekday: 1, time: '17:30', seats: 1 },
    { id: 'cardio', name: 'Dance Cardio', weekday: 3, time: '18:00', seats: 2 },
    { id: 'stretch', name: 'Weekend Stretch', weekday: 6, time: '08:00', seats: 3 }
];
const reservationPrefix = 'slimgym.demo.reservations.';
const presencePrefix = 'slimgym.demo.presence.';
const rewardPerVisit = 50;
const monthlyRewardCap = 500;
const gymDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila', dateStyle: 'short' });
const sessionLabel = new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
});
const signInForm = document.querySelector('#member-sign-in');
const profileSelect = document.querySelector('#demo-member');
const dashboard = document.querySelector('#member-dashboard');
const memberName = document.querySelector('#member-name');
const memberPlan = document.querySelector('#member-plan');
const balance = document.querySelector('#reward-balance');
const netCost = document.querySelector('#member-net-cost');
const visitList = document.querySelector('#member-visits');
const status = document.querySelector('#member-status');
const occupancyDisplay = document.querySelector('#occupancy-display');
const occupancy = document.querySelector('#demo-occupancy');
const bookingSignIn = document.querySelector('#booking-sign-in');
const bookingForm = document.querySelector('#class-booking-form');
const classSelect = document.querySelector('#demo-class');
const bookingStatus = document.querySelector('#booking-status');

function refreshProfiles() {
    const selected = profileSelect.value;
    profiles.clear();
    for (const [id, profile] of seededProfiles) {
        profiles.set(id, profile);
    }

    for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (key?.startsWith(membershipPrefix)) {
            const id = key.slice(membershipPrefix.length);
            const membership = readDemoMembership(id);
            if (membership) {
                profiles.set(id, { ...membership, sampleDaysAgo: [] });
            }
        }
    }

    profileSelect.replaceChildren(new Option('Choose a profile', ''));
    for (const [id, profile] of profiles) {
        profileSelect.add(new Option(profile.name, id));
    }
    if (profiles.has(selected)) {
        profileSelect.value = selected;
    }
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

function upcomingSessions() {
    const now = Date.now();
    const today = gymDate.format(now);
    const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();

    return classSchedule.map(session => {
        let daysAway = (session.weekday - weekday + 7) % 7;
        let date = gymDate.format(now + daysAway * 86_400_000);
        let start = new Date(`${date}T${session.time}:00+08:00`);
        if (start.getTime() <= now) {
            daysAway += 7;
            date = gymDate.format(now + daysAway * 86_400_000);
            start = new Date(`${date}T${session.time}:00+08:00`);
        }
        return { ...session, id: `${session.id}.${date}`, start };
    }).sort((first, second) => first.start - second.start);
}

function reservationsFor(sessionId) {
    return JSON.parse(localStorage.getItem(reservationPrefix + sessionId) ?? '[]');
}

function refreshClasses(member) {
    const selected = classSelect.value;
    classSelect.replaceChildren(new Option('Choose a demo class', ''));
    for (const session of upcomingSessions()) {
        const reservations = reservationsFor(session.id);
        const available = session.seats - reservations.length;
        const availability = reservations.includes(member) ? 'Reserved' : `${available} available`;
        const label = `${session.name} · ${sessionLabel.format(session.start)} · ${availability}`;
        classSelect.add(new Option(label, session.id));
    }
    if (Array.from(classSelect.options).some(option => option.value === selected)) {
        classSelect.value = selected;
    }
}

function refreshOccupancy() {
    const count = [...profiles.keys()].filter(member => localStorage.getItem(presencePrefix + member) !== null).length;
    occupancy.value = `${count} ${count === 1 ? 'member' : 'members'} checked in`;
    occupancyDisplay.hidden = false;
}

function showDashboard(member, visits) {
    const month = gymDate.format(Date.now()).slice(0, 7);
    const eligibleDays = new Set(visits.filter(date => date.startsWith(month)));
    const cashBack = Math.min(eligibleDays.size * rewardPerVisit, monthlyRewardCap);

    const profile = profiles.get(member);
    const planId = profile.planId ?? 'standard';
    memberName.textContent = profile.name;
    memberPlan.textContent = describePlan(planId);
    balance.textContent = demoMoney.format(cashBack);
    netCost.textContent = demoMoney.format(demoPlans.get(planId).monthlyFee - cashBack);
    visitList.replaceChildren();
    for (const visit of [...new Set(visits)].sort().reverse()) {
        const item = document.createElement('li');
        item.textContent = visit;
        visitList.append(item);
    }

    signInForm.hidden = true;
    dashboard.hidden = false;
    refreshClasses(member);
    bookingSignIn.hidden = true;
    bookingForm.hidden = false;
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
        memberPlan.textContent = '';
        balance.textContent = '';
        netCost.textContent = '';
        visitList.replaceChildren();
        signInForm.reset();
        signInForm.hidden = false;
        bookingForm.hidden = true;
        bookingForm.reset();
        bookingSignIn.hidden = false;
        bookingStatus.textContent = '';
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
        const alreadyRecorded = visits.includes(today);
        if (!alreadyRecorded) {
            visits.push(today);
            localStorage.setItem(visitsKey(member), JSON.stringify(visits));
        }

        localStorage.setItem(presencePrefix + member, 'checked-in');
        refreshOccupancy();
        showDashboard(member, visits);
        status.textContent = alreadyRecorded
            ? 'Checked in. Today’s demo visit is already recorded.'
            : 'Checked in and recorded a demo visit.';
    } catch {
        status.textContent = 'Unable to save this visit. Allow browser storage and try again.';
    }
});

document.querySelector('#member-check-out').addEventListener('click', () => {
    try {
        const member = sessionStorage.getItem(sessionKey);
        if (!profiles.has(member)) {
            status.textContent = 'Sign in to check out of the demo gym.';
            return;
        }

        const key = presencePrefix + member;
        if (localStorage.getItem(key) === null) {
            status.textContent = 'You are already checked out.';
            return;
        }

        localStorage.removeItem(key);
        refreshOccupancy();
        status.textContent = 'Checked out of the demo gym.';
    } catch {
        status.textContent = 'Unable to check out. Allow browser storage and try again.';
    }
});

bookingForm.addEventListener('submit', async event => {
    event.preventDefault();
    try {
        const member = sessionStorage.getItem(sessionKey);
        if (!profiles.has(member)) {
            bookingStatus.textContent = 'Sign in to reserve a spot.';
            return;
        }
        if (!navigator.locks) {
            bookingStatus.textContent = 'Use the HTTPS site in a browser that supports safe reservation updates.';
            return;
        }

        const sessionId = classSelect.value;
        // Serialize seat updates across tabs sharing this browser's demo storage.
        const message = await navigator.locks.request(reservationPrefix + sessionId, () => {
            if (sessionStorage.getItem(sessionKey) !== member) {
                return 'Sign in again to reserve a spot.';
            }

            const session = upcomingSessions().find(option => option.id === sessionId);
            if (!session) {
                return 'That session has started. Choose an upcoming class.';
            }
            const reservations = reservationsFor(sessionId);
            if (reservations.includes(member)) {
                return 'You already reserved a spot for this session.';
            }
            if (reservations.length >= session.seats) {
                return 'This session is full. Choose another class.';
            }

            reservations.push(member);
            localStorage.setItem(reservationPrefix + sessionId, JSON.stringify(reservations));
            return `Reserved a spot for ${session.name}.`;
        });

        if (sessionStorage.getItem(sessionKey) === member) {
            refreshClasses(member);
            bookingStatus.textContent = message;
        }
    } catch {
        bookingStatus.textContent = 'Unable to save this reservation. Allow browser storage and try again.';
    }
});

window.addEventListener('storage', event => {
    try {
        const membershipChanged = event.key === null || event.key.startsWith(membershipPrefix);
        if (membershipChanged) {
            refreshProfiles();
        }
        if (membershipChanged || event.key.startsWith(presencePrefix)) {
            refreshOccupancy();
        }
        const member = sessionStorage.getItem(sessionKey);
        if (profiles.has(member) && (event.key === null || event.key.startsWith(reservationPrefix))) {
            refreshClasses(member);
        }
    } catch {
        status.textContent = 'Unable to refresh demo data. Reload the page to try again.';
    }
});

signInForm.hidden = false;
try {
    refreshProfiles();
    refreshOccupancy();
    const member = sessionStorage.getItem(sessionKey);
    if (profiles.has(member)) {
        showDashboard(member, loadVisits(member));
    }
} catch {
    status.textContent = 'Unable to load the demo session. Allow browser storage and try again.';
}
