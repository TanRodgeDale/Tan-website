const draftKey = 'slimgym.demo.checkout';
const signUp = document.querySelector('#membership-sign-up');
const checkout = document.querySelector('#membership-checkout');
const checkoutHeading = document.querySelector('#checkout-heading');
const planSelect = document.querySelector('#membership-plan');
const planSummary = document.querySelector('#checkout-plan');
const pendingMessage = document.querySelector('#checkout-pending');
const activePanel = document.querySelector('#membership-active');
const checkoutStatus = document.querySelector('#checkout-status');
const approve = document.querySelector('#approve-payment');
const decline = document.querySelector('#decline-payment');

for (const planId of demoPlans.keys()) {
    planSelect.add(new Option(describePlan(planId), planId));
}

function loadDraft() {
    return JSON.parse(sessionStorage.getItem(draftKey));
}

function renderCheckout(draft) {
    const membership = draft && readDemoMembership(draft.id);
    const active = Boolean(membership);
    const pending = Boolean(draft) && !active;

    signUp.hidden = Boolean(draft);
    checkout.hidden = !draft;
    pendingMessage.hidden = !pending;
    approve.hidden = !pending;
    decline.hidden = !pending;
    activePanel.hidden = !active;
    planSummary.textContent = draft ? describePlan(draft.planId) : '';
}

signUp.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(signUp);
    const name = fields.get('name').trim();
    const planId = fields.get('plan');

    if (!name || !demoPlans.has(planId)) {
        checkoutStatus.textContent = 'Enter a fictional name and choose a demo plan.';
        return;
    }

    try {
        const draft = { id: crypto.randomUUID(), name, planId };
        sessionStorage.setItem(draftKey, JSON.stringify(draft));
        renderCheckout(draft);
        checkoutStatus.textContent = '';
        checkoutHeading.focus();
    } catch {
        checkoutStatus.textContent = 'Unable to start demo checkout. Allow browser storage and try again.';
    }
});

approve.addEventListener('click', async () => {
    approve.disabled = true;
    try {
        const draft = loadDraft();
        if (!draft) {
            return;
        }
        if (!navigator.locks) {
            checkoutStatus.textContent = 'Open the HTTPS site in a browser that supports safe checkout updates.';
            return;
        }

        const memberKey = membershipPrefix + draft.id;
        const created = await navigator.locks.request(memberKey, () => {
            if (readDemoMembership(draft.id)) {
                return false;
            }

            const membership = { name: draft.name, planId: draft.planId, activatedAt: Date.now() };
            localStorage.setItem(memberKey, JSON.stringify(membership));
            return true;
        });

        renderCheckout(loadDraft());
        checkoutStatus.textContent = created
            ? 'Simulated payment approved. Demo membership activated.'
            : 'This demo payment was already approved. Membership is active.';
        document.querySelector('#activated-member-link').focus();
    } catch {
        checkoutStatus.textContent = 'The demo payment confirmation could not be saved. Try again.';
    } finally {
        approve.disabled = false;
    }
});

decline.addEventListener('click', () => {
    try {
        const draft = loadDraft();
        if (draft && readDemoMembership(draft.id)) {
            renderCheckout(draft);
            checkoutStatus.textContent = 'This demo payment was already approved. Membership is active.';
            return;
        }
        checkoutStatus.textContent = 'Simulated payment declined. Your demo membership is still pending.';
    } catch {
        checkoutStatus.textContent = 'Unable to read this demo checkout. Allow browser storage and try again.';
    }
});

document.querySelector('#new-demo-sign-up').addEventListener('click', () => {
    try {
        sessionStorage.removeItem(draftKey);
        renderCheckout(null);
        signUp.reset();
        checkoutStatus.textContent = '';
        document.querySelector('#membership-name').focus();
    } catch {
        checkoutStatus.textContent = 'Unable to reset this demo checkout. Allow browser storage and try again.';
    }
});

try {
    renderCheckout(loadDraft());
} catch {
    checkoutStatus.textContent = 'Demo checkout is unavailable when browser storage is disabled.';
}
