        function runScan() {
            document.getElementById('results').classList.add('hidden');
            document.getElementById('scan-progress').classList.remove('hidden');

            setTimeout(() => {
                document.getElementById('scan-progress').classList.add('hidden');
                document.getElementById('results').classList.remove('hidden');
            }, 1500);
        }

/* --- Event wiring (replaces inline event-handler attributes; required by CSP script-src-attr 'none') --- */
document.querySelector('.scan-btn').addEventListener('click', runScan);
