let chart;
let contributions = [];

// Load data from localStorage
function loadData() {
    const saved = localStorage.getItem('investmentTrackerData');
    if (saved) {
        const data = JSON.parse(saved);
        contributions = data.contributions || [];
        document.getElementById('currentValue').value = data.currentValue || 400;
        updateContributionList();
    }
}

// Save data to localStorage
function saveData() {
    const data = {
        contributions: contributions,
        currentValue: parseFloat(document.getElementById('currentValue').value) || 0
    };
    localStorage.setItem('investmentTrackerData', JSON.stringify(data));
}

function calculateProjections() {
    const initialAmount = parseFloat(document.getElementById('initialAmount').value) || 0;
    const biweeklyContribution = parseFloat(document.getElementById('biweeklyContribution').value) || 0;
    const annualReturn = parseFloat(document.getElementById('annualReturn').value) || 0;
    const years = parseInt(document.getElementById('years').value) || 0;

    const monthlyRate = Math.pow(1 + annualReturn / 100, 1/12) - 1;
    const contributionsPerYear = 26;
    const data = [];

    for (let year = 0; year <= years; year++) {
        const periodsElapsed = year * contributionsPerYear;
        
        let projectedBalance = initialAmount * Math.pow(1 + monthlyRate, year * 12);
        
        if (year > 0) {
            const fvAnnuity = biweeklyContribution * 
                ((Math.pow(1 + monthlyRate, year * 12) - 1) / monthlyRate) * 
                (26 / 12);
            projectedBalance += fvAnnuity;
        }
        
        const totalContributed = initialAmount + (biweeklyContribution * periodsElapsed);
        const gains = projectedBalance - totalContributed;
        
        data.push({
            year: year,
            balance: Math.round(projectedBalance),
            contributed: Math.round(totalContributed),
            gains: Math.round(gains)
        });
    }
    
    return data;
}

function updateMetrics() {
    const projectionData = calculateProjections();
    const years = parseInt(document.getElementById('years').value) || 0;
    const finalData = projectionData[projectionData.length - 1];

    document.getElementById('metricYears').textContent = `Year ${years}`;
    document.getElementById('finalBalance').textContent = `$${finalData.balance.toLocaleString()}`;
    document.getElementById('totalGains').textContent = `$${finalData.gains.toLocaleString()}`;
    document.getElementById('totalContributed').textContent = `$${finalData.contributed.toLocaleString()}`;
    
    const roi = ((finalData.gains / finalData.contributed) * 100).toFixed(0);
    document.getElementById('roiPercent').textContent = `${roi}%`;
}

function updateTargetCalculator() {
    const targetAmount = parseFloat(document.getElementById('targetAmount').value) || 0;
    const projectionData = calculateProjections();
    
    let yearsToTarget = null;
    for (let i = 0; i < projectionData.length; i++) {
        if (projectionData[i].balance >= targetAmount) {
            yearsToTarget = projectionData[i].year;
            break;
        }
    }

    document.getElementById('targetLabel').textContent = `to reach $${targetAmount.toLocaleString()}`;
    
    if (yearsToTarget !== null) {
        document.getElementById('yearsToTarget').textContent = `${yearsToTarget} years`;
    } else {
        document.getElementById('yearsToTarget').textContent = `50+ years`;
    }
}

function updateChart() {
    const projectionData = calculateProjections();
    
    const ctx = document.getElementById('growthChart').getContext('2d');
    
    if (chart) {
        chart.destroy();
    }

    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: projectionData.map(d => `Year ${d.year}`),
            datasets: [
                {
                    label: 'Total Balance',
                    data: projectionData.map(d => d.balance),
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Contributions',
                    data: projectionData.map(d => d.contributed),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: '#ffffff'
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': $' + context.parsed.y.toLocaleString();
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#94a3b8',
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    },
                    grid: {
                        color: '#374151'
                    }
                },
                x: {
                    ticks: {
                        color: '#94a3b8'
                    },
                    grid: {
                        color: '#374151'
                    }
                }
            }
        }
    });
}

function updateMilestones() {
    const milestones = [1000, 5000, 10000, 25000, 50000, 100000];
    const projectionData = calculateProjections();
    const grid = document.getElementById('milestonesGrid');
    
    grid.innerHTML = '';
    
    milestones.forEach(milestone => {
        const yearReached = projectionData.find(d => d.balance >= milestone);
        const div = document.createElement('div');
        div.className = 'milestone-card';
        div.innerHTML = `
            <div class="milestone-value">$${(milestone / 1000)}K</div>
            <div class="milestone-year">${yearReached ? `Year ${yearReached.year}` : 'Beyond projection'}</div>
        `;
        grid.appendChild(div);
    });
}

function addContribution() {
    const date = document.getElementById('contributionDate').value;
    const amount = parseFloat(document.getElementById('contributionAmount').value);
    
    if (date && amount) {
        contributions.push({
            date: date,
            amount: amount,
            id: Date.now()
        });
        
        contributions.sort((a, b) => new Date(a.date) - new Date(b.date));
        
        document.getElementById('contributionDate').value = '';
        document.getElementById('contributionAmount').value = '';
        
        updateContributionList();
        saveData();
    }
}

function removeContribution(id) {
    contributions = contributions.filter(c => c.id !== id);
    updateContributionList();
    saveData();
}

function updateContributionList() {
    const list = document.getElementById('contributionList');
    const currentValue = parseFloat(document.getElementById('currentValue').value) || 0;
    
    if (contributions.length === 0) {
        list.innerHTML = '<div class="empty-state">No contributions tracked yet. Add your first one above!</div>';
    } else {
        list.innerHTML = contributions.map(c => `
            <div class="contribution-item">
                <div class="contribution-item-info">
                    <span class="contribution-date">${new Date(c.date).toLocaleDateString()}</span>
                    <span class="contribution-amount">$${c.amount.toFixed(2)}</span>
                </div>
                <button class="btn btn-remove" onclick="removeContribution(${c.id})">Remove</button>
            </div>
        `).join('');
    }
    
    const totalContributed = contributions.reduce((sum, c) => sum + c.amount, 0);
    const actualGains = currentValue - totalContributed;
    const actualReturnPercent = totalContributed > 0 ? ((actualGains / totalContributed) * 100).toFixed(2) : 0;
    
    document.getElementById('totalActualContributions').textContent = `$${totalContributed.toFixed(2)}`;
    
    const gainsEl = document.getElementById('actualGains');
    gainsEl.textContent = `$${actualGains.toFixed(2)} (${actualReturnPercent}%)`;
    gainsEl.className = actualGains >= 0 ? 'value green' : 'value red';

    saveData();
}

function updateAll() {
    updateMetrics();
    updateTargetCalculator();
    updateChart();
    updateMilestones();
}

// Event listeners
document.getElementById('initialAmount').addEventListener('input', updateAll);
document.getElementById('biweeklyContribution').addEventListener('input', updateAll);
document.getElementById('annualReturn').addEventListener('input', updateAll);
document.getElementById('years').addEventListener('input', updateAll);
document.getElementById('targetAmount').addEventListener('input', updateTargetCalculator);
document.getElementById('currentValue').addEventListener('input', () => {
    updateContributionList();
    saveData();
});

// Initialize
loadData();
updateAll();