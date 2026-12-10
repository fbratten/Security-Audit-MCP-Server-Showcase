        const stages = [
            {
                id: 1,
                duration: 800,
                results: `
                    <div class="result-row">
                        <span class="result-label">Languages</span>
                        <span class="result-value">Python, JavaScript</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">Package Managers</span>
                        <span class="result-value">pip, npm</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">Scanners Applied</span>
                        <span class="result-value">5</span>
                    </div>
                `
            },
            {
                id: 2,
                duration: 1200,
                results: `
                    <div class="result-row">
                        <span class="result-label">Secrets Found</span>
                        <span class="result-value danger">2</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">Files Scanned</span>
                        <span class="result-value">147</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">Duration</span>
                        <span class="result-value">1.2s</span>
                    </div>
                `
            },
            {
                id: 3,
                duration: 1500,
                results: `
                    <div class="result-row">
                        <span class="result-label">Vulnerabilities</span>
                        <span class="result-value warning">8</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">Critical</span>
                        <span class="result-value danger">1</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">High</span>
                        <span class="result-value warning">3</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">KEV Matches</span>
                        <span class="result-value danger">1</span>
                    </div>
                `
            },
            {
                id: 4,
                duration: 2000,
                results: `
                    <div class="result-row">
                        <span class="result-label">Code Issues</span>
                        <span class="result-value warning">12</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">High Severity</span>
                        <span class="result-value warning">4</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">CWEs Identified</span>
                        <span class="result-value">CWE-79, CWE-89, CWE-78</span>
                    </div>
                `
            },
            {
                id: 5,
                duration: 500,
                results: `
                    <div class="result-row">
                        <span class="result-label">no_secrets</span>
                        <span class="result-value danger">FAILED</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">no_kev_vulnerabilities</span>
                        <span class="result-value danger">FAILED</span>
                    </div>
                    <div class="result-row">
                        <span class="result-label">no_critical_vulnerabilities</span>
                        <span class="result-value danger">FAILED</span>
                    </div>
                `
            }
        ];

        let running = false;

        async function startAudit() {
            if (running) return;
            running = true;

            const btn = document.getElementById('audit-btn');
            btn.disabled = true;
            btn.innerHTML = '<div class="spinner"></div> Running Audit...';

            // Reset all stages
            for (let i = 1; i <= 5; i++) {
                document.getElementById(`stage-${i}`).className = 'stage';
                document.getElementById(`stage-${i}-status`).textContent = 'Pending';
                document.getElementById(`stage-${i}-results`).classList.add('hidden');
            }
            document.getElementById('verdict-section').classList.remove('visible', 'go', 'conditional', 'nogo');

            let totalDuration = 0;

            // Run each stage
            for (const stage of stages) {
                const stageEl = document.getElementById(`stage-${stage.id}`);
                const statusEl = document.getElementById(`stage-${stage.id}-status`);
                const resultsEl = document.getElementById(`stage-${stage.id}-results`);

                // Start stage
                stageEl.className = 'stage active';
                statusEl.innerHTML = '<div class="spinner"></div> Running...';

                await sleep(stage.duration);
                totalDuration += stage.duration;

                // Complete stage
                stageEl.className = 'stage complete';
                statusEl.textContent = 'Complete';
                resultsEl.innerHTML = stage.results;
                resultsEl.classList.remove('hidden');
            }

            // Show verdict
            await sleep(500);
            const verdictSection = document.getElementById('verdict-section');
            verdictSection.className = 'verdict-section visible nogo';
            document.getElementById('final-verdict').textContent = 'NO-GO';
            document.getElementById('final-score').textContent = 'Score: 45/100';
            document.getElementById('total-findings').textContent = '22';
            document.getElementById('critical-count').textContent = '1';
            document.getElementById('critical-count').className = 'result-value danger';
            document.getElementById('high-count').textContent = '7';
            document.getElementById('high-count').className = 'result-value warning';
            document.getElementById('gates-passed').textContent = '0/3';
            document.getElementById('scan-duration').textContent = ((totalDuration + 500) / 1000).toFixed(1) + 's';

            btn.disabled = false;
            btn.innerHTML = '<span>&#8635;</span> Run Again';
            running = false;
        }

        function sleep(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        // ---- Event wiring (replaces inline event-handler attributes; required by CSP script-src-attr 'none') ----
        document.getElementById('audit-btn').addEventListener('click', startAudit);
