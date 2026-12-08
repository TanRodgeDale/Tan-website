const visitsInput = document.querySelector('#eligible-visits');
const estimate = document.querySelector('#cash-back-estimate');
const monthlyFee = Number(document.querySelector('#monthly-fee').value);
const rewardPerVisit = Number(document.querySelector('#reward-per-visit').value);
const rewardCap = Number(document.querySelector('#reward-cap').value);
const pesos = new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0
});

function updateEstimate() {
    const visits = visitsInput.valueAsNumber;
    const cashBack = Math.min(visits * rewardPerVisit, rewardCap);
    const netCost = monthlyFee - cashBack;
    const visitLabel = visits === 1 ? 'visit' : 'visits';

    estimate.value = `${visits} ${visitLabel} · Estimated cash-back ${pesos.format(cashBack)} · Net monthly cost ${pesos.format(netCost)}`;
}

visitsInput.addEventListener('input', updateEstimate);
updateEstimate();
document.querySelector('#cash-back-controls').hidden = false;
