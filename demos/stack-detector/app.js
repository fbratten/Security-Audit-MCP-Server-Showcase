        const projects = {
            python: {
                tree: `<span class="folder">my-python-app/</span>
├── <span class="manifest">pyproject.toml</span>
├── <span class="manifest">requirements.txt</span>
├── <span class="file">.gitignore</span>
├── <span class="file">README.md</span>
├── <span class="folder">src/</span>
│   ├── <span class="file">__init__.py</span>
│   ├── <span class="file">main.py</span>
│   └── <span class="file">utils.py</span>
└── <span class="folder">tests/</span>
    ├── <span class="file">__init__.py</span>
    └── <span class="file">test_main.py</span>`,
                result: {
                    project_path: "/path/to/my-python-app",
                    languages: ["python"],
                    package_managers: ["pip"],
                    ecosystems: ["pypi"],
                    manifests: [
                        { name: "pyproject.toml", path: "pyproject.toml", package_manager: "pip", ecosystem: "pypi" },
                        { name: "requirements.txt", path: "requirements.txt", package_manager: "pip", ecosystem: "pypi" }
                    ],
                    has_dockerfile: false,
                    has_docker_compose: false,
                    has_git: true,
                    applicable_scanners: ["gitleaks", "osv-scanner", "semgrep", "bandit", "syft"]
                }
            },
            node: {
                tree: `<span class="folder">my-node-app/</span>
├── <span class="manifest">package.json</span>
├── <span class="manifest">package-lock.json</span>
├── <span class="file">.gitignore</span>
├── <span class="file">README.md</span>
├── <span class="folder">src/</span>
│   ├── <span class="file">index.js</span>
│   ├── <span class="file">api.js</span>
│   └── <span class="file">utils.js</span>
└── <span class="folder">tests/</span>
    └── <span class="file">index.test.js</span>`,
                result: {
                    project_path: "/path/to/my-node-app",
                    languages: ["javascript"],
                    package_managers: ["npm"],
                    ecosystems: ["npm"],
                    manifests: [
                        { name: "package.json", path: "package.json", package_manager: "npm", ecosystem: "npm" },
                        { name: "package-lock.json", path: "package-lock.json", package_manager: "npm", ecosystem: "npm" }
                    ],
                    has_dockerfile: false,
                    has_docker_compose: false,
                    has_git: true,
                    applicable_scanners: ["gitleaks", "osv-scanner", "semgrep", "syft"]
                }
            },
            mixed: {
                tree: `<span class="folder">fullstack-app/</span>
├── <span class="manifest">pyproject.toml</span>
├── <span class="file">Dockerfile</span>
├── <span class="file">docker-compose.yml</span>
├── <span class="file">.gitignore</span>
├── <span class="folder">backend/</span>
│   ├── <span class="manifest">requirements.txt</span>
│   ├── <span class="file">app.py</span>
│   └── <span class="file">models.py</span>
└── <span class="folder">frontend/</span>
    ├── <span class="manifest">package.json</span>
    ├── <span class="manifest">yarn.lock</span>
    └── <span class="folder">src/</span>
        ├── <span class="file">App.jsx</span>
        └── <span class="file">index.js</span>`,
                result: {
                    project_path: "/path/to/fullstack-app",
                    languages: ["python", "javascript"],
                    package_managers: ["pip", "yarn"],
                    ecosystems: ["pypi", "npm"],
                    manifests: [
                        { name: "pyproject.toml", path: "pyproject.toml", package_manager: "pip", ecosystem: "pypi" },
                        { name: "requirements.txt", path: "backend/requirements.txt", package_manager: "pip", ecosystem: "pypi" },
                        { name: "package.json", path: "frontend/package.json", package_manager: "yarn", ecosystem: "npm" },
                        { name: "yarn.lock", path: "frontend/yarn.lock", package_manager: "yarn", ecosystem: "npm" }
                    ],
                    has_dockerfile: true,
                    has_docker_compose: true,
                    has_git: true,
                    applicable_scanners: ["gitleaks", "osv-scanner", "semgrep", "bandit", "syft"],
                    nested_projects: ["backend/", "frontend/"]
                }
            }
        };

        function selectProject(type) {
            document.querySelectorAll('.project-btn').forEach(btn => btn.classList.remove('active'));
            event.target.classList.add('active');

            const project = projects[type];
            document.getElementById('file-tree').innerHTML = project.tree;

            // Update result cards
            const result = project.result;

            document.getElementById('languages').innerHTML = result.languages
                .map(l => `<span class="tag ${l === 'python' ? 'python' : 'node'}">${l}</span>`)
                .join('');

            document.getElementById('pkg-managers').innerHTML = result.package_managers
                .map(p => `<span class="tag">${p}</span>`)
                .join('');

            document.getElementById('ecosystems').innerHTML = result.ecosystems
                .map(e => `<span class="tag">${e}</span>`)
                .join('');

            document.getElementById('scanners').innerHTML = result.applicable_scanners
                .map(s => `<span class="tag scanner">${s}</span>`)
                .join('');

            // Update JSON output
            document.getElementById('json-output').innerHTML = syntaxHighlight(JSON.stringify(result, null, 2));
        }

        function syntaxHighlight(json) {
            return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function (match) {
                let cls = 'json-number';
                if (/^"/.test(match)) {
                    if (/:$/.test(match)) {
                        cls = 'json-key';
                    } else {
                        cls = 'json-string';
                    }
                } else if (/true|false/.test(match)) {
                    cls = 'json-bool';
                }
                return '<span class="' + cls + '">' + match + '</span>';
            });
        }

        // CSP: event listeners replacing former inline onclick attributes
        document.querySelectorAll('.project-btn[data-project]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                selectProject(btn.dataset.project);
            });
        });

        // Initialize with Python project
        selectProject('python');
