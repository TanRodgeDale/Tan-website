const demoPlans = new Map([
    ['standard', { name: 'Standard', monthlyFee: 1000 }],
    ['flexible', { name: 'Flexible', monthlyFee: 1200 }]
]);
const membershipPrefix = 'slimgym.demo.membership.';
const demoMoney = new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0
});

function describePlan(planId) {
    const plan = demoPlans.get(planId);
    return `${plan.name} · ${demoMoney.format(plan.monthlyFee)} per month`;
}

function readDemoMembership(id) {
    const membership = JSON.parse(localStorage.getItem(membershipPrefix + id));
    return membership && demoPlans.has(membership.planId) ? membership : null;
}
