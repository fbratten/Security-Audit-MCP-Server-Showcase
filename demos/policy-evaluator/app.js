        function evaluatePolicy() {
            const hasSecret = document.getElementById('finding-secret').checked;
            const hasKEV = document.getElementById('finding-kev').checked;
            const hasCritical = document.getElementById('finding-critical').checked;
            const hasHigh = document.getElementById('finding-high').checked;
            const hasMedium = document.getElementById('finding-medium').checked;
            const hasLow = document.getElementById('finding-low').checked;

            // Gate evaluation
            const gates = [
                { name: 'no_secrets', pass: !hasSecret },
                { name: 'no_kev_vulnerabilities', pass: !hasKEV },
                { name: 'no_critical_vulnerabilities', pass: !hasCritical }
            ];

            const gatesFailed = gates.filter(g => !g.pass);

            // Score calculation
            let score = 100;
            let secretsDeduction = 0;
            let vulnDeduction = 0;
            let codeDeduction = 0;

            if (hasSecret) secretsDeduction = 17.5; // High severity * 0.7 * 25
            if (hasCritical) vulnDeduction += 35; // Critical * 1.0 * 35
            if (hasHigh) vulnDeduction += 21 * 0.7; // 3 high * 0.7 * 35/3.5
            if (hasMedium) codeDeduction += 10; // 5 medium * 0.4 * 5
            if (hasLow) codeDeduction += 2.5; // 10 low * 0.1 * 2.5

            score -= secretsDeduction + vulnDeduction + codeDeduction;
            score = Math.max(0, Math.round(score));

            // Determine verdict
            let verdict, verdictClass;
            if (gatesFailed.length > 0) {
                verdict = 'NO-GO';
                verdictClass = 'verdict-nogo';
            } else if (score >= 80) {
                verdict = 'GO';
                verdictClass = 'verdict-go';
            } else if (score >= 50) {
                verdict = 'CONDITIONAL';
                verdictClass = 'verdict-conditional';
            } else {
                verdict = 'NO-GO';
                verdictClass = 'verdict-nogo';
            }

            // Update UI
            const verdictDisplay = document.getElementById('verdict-display');
            verdictDisplay.className = 'verdict-display ' + verdictClass;
            verdictDisplay.querySelector('.verdict-label').textContent = verdict;
            document.getElementById('score-value').textContent = score;

            const scoreFill = document.getElementById('score-fill');
            scoreFill.style.width = score + '%';
            if (score >= 80) scoreFill.style.background = 'var(--accent-green)';
            else if (score >= 50) scoreFill.style.background = 'var(--accent-yellow)';
            else scoreFill.style.background = 'var(--accent-red)';

            // Update gates
            const gatesList = document.getElementById('gates-list');
            gatesList.innerHTML = gates.map(g => `
                <div class="gate-item ${g.pass ? 'gate-pass' : 'gate-fail'}">
                    <span class="gate-icon">${g.pass ? '&#10004;' : '&#10008;'}</span>
                    <span class="gate-name">${g.name}</span>
                    <span class="gate-status">${g.pass ? 'PASS' : 'FAIL'}</span>
                </div>
            `).join('');

            // Update deductions
            document.getElementById('secrets-deduction').style.display = secretsDeduction > 0 ? 'flex' : 'none';
            document.getElementById('secrets-deduction').querySelector('.deduction').textContent = `-${secretsDeduction.toFixed(1)}`;

            document.getElementById('vuln-deduction').style.display = vulnDeduction > 0 ? 'flex' : 'none';
            document.getElementById('vuln-deduction').querySelector('.deduction').textContent = `-${vulnDeduction.toFixed(1)}`;

            document.getElementById('code-deduction').style.display = codeDeduction > 0 ? 'flex' : 'none';
            document.getElementById('code-deduction').querySelector('.deduction').textContent = `-${codeDeduction.toFixed(1)}`;

            // Update recommendations
            const recommendations = [];
            if (hasSecret) recommendations.push('Remove hardcoded secrets and rotate credentials');
            if (hasKEV) recommendations.push('Patch actively exploited vulnerabilities immediately');
            if (hasCritical) recommendations.push('Update dependencies with critical CVEs');
            if (hasHigh) recommendations.push('Address high severity vulnerabilities');
            if (hasMedium) recommendations.push('Review and fix medium severity code issues');

            const recsContainer = document.getElementById('recommendations');
            const recsList = document.getElementById('recommendations-list');
            if (recommendations.length > 0) {
                recsContainer.style.display = 'block';
                recsList.innerHTML = recommendations.map(r => `<li>${r}</li>`).join('');
            } else {
                recsContainer.style.display = 'none';
            }
        }

        // Initialize
        evaluatePolicy();

        // --- Event wiring (replaces former inline onchange="evaluatePolicy()" attributes) ---
        ['finding-secret', 'finding-kev', 'finding-critical', 'finding-high', 'finding-medium', 'finding-low'].forEach(function (id) {
            document.getElementById(id).addEventListener('change', evaluatePolicy);
        });
