pipeline {
    agent any

    environment {
        // Pull the Snyk token from Jenkins credentials manager
        // Never hardcode secrets in Jenkinsfiles
        SNYK_TOKEN = credentials('SNYK_TOKEN')
        
        // The URL of your vulnerable app once it's running
        TARGET_URL = 'http://localhost:3000'
        
        // ZAP report output path
        ZAP_REPORT = 'zap-report.html'
    }

    stages {

        // ─────────────────────────────────────────
        // STAGE 1: Checkout source code from GitHub
        // ─────────────────────────────────────────
        stage('Checkout') {
            steps {
                echo '=== Stage 1: Checking out source code ==='
                checkout scm
            }
        }

        // ─────────────────────────────────────────
        // STAGE 2: Install Node.js dependencies
        // ─────────────────────────────────────────
        stage('Build') {
            steps {
                echo '=== Stage 2: Installing dependencies ==='
                sh 'npm install'
            }
        }

        // ─────────────────────────────────────────
        // STAGE 3: SAST — Snyk Code (static analysis)
        // Scans source code for insecure patterns
        // without running the application
        // ─────────────────────────────────────────
        stage('SAST - Snyk Code') {
            steps {
                echo '=== Stage 3: SAST — Snyk Code Static Analysis ==='
                sh '''
                    # Authenticate Snyk using the token from Jenkins credentials
                    snyk auth $SNYK_TOKEN
                    
                    # Run SAST scan on the source code
                    # --severity-threshold=medium → fail pipeline on medium+ issues
                    # || true → prevents pipeline from stopping; we want to capture ALL findings
                    snyk code test --severity-threshold=medium --json > snyk-sast-results.json || true
                    
                    # Print a human-readable summary to the Jenkins console log
                    echo "=== SAST Findings Summary ==="
                    cat snyk-sast-results.json | python3 -c "
import json, sys
data = json.load(sys.stdin)
runs = data.get('runs', [])
if runs:
    results = runs[0].get('results', [])
    print(f'Total SAST issues found: {len(results)}')
    for r in results:
        level = r.get('level', 'unknown')
        msg = r.get('message', {}).get('text', 'No message')[:100]
        print(f'  [{level.upper()}] {msg}')
else:
    print('No SAST results structure found — check snyk-sast-results.json')
" || echo "Could not parse SAST JSON — raw output saved to snyk-sast-results.json"
                '''
            }
        }

        // ─────────────────────────────────────────
        // STAGE 4: SCA — Snyk Open Source
        // Scans dependencies (package.json) for known CVEs
        // ─────────────────────────────────────────
        stage('SCA - Snyk Open Source') {
            steps {
                echo '=== Stage 4: SCA — Snyk Open Source Dependency Scan ==='
                sh '''
                    # Run SCA scan — checks dependencies against Snyk vulnerability DB
                    # --json → machine-readable output for the report
                    snyk test --json > snyk-sca-results.json || true
                    
                    # Human-readable summary
                    echo "=== SCA Dependency Findings ==="
                    cat snyk-sca-results.json | python3 -c "
import json, sys
data = json.load(sys.stdin)
vulns = data.get('vulnerabilities', [])
print(f'Total dependency vulnerabilities: {len(vulns)}')
severity_counts = {}
for v in vulns:
    sev = v.get('severity', 'unknown')
    severity_counts[sev] = severity_counts.get(sev, 0) + 1
for sev, count in sorted(severity_counts.items()):
    print(f'  {sev.upper()}: {count}')
" || echo "Could not parse SCA JSON"
                '''
            }
        }

        // ─────────────────────────────────────────
        // STAGE 5: Start the vulnerable app
        // DAST requires a running application to scan
        // ─────────────────────────────────────────
        stage('Start App for DAST') {
            steps {
                echo '=== Stage 5: Starting vulnerable application for DAST ==='
                sh '''
                    # Kill any existing process on port 3000 (cleanup from previous runs)
                    pkill -f "node app.js" || true
                    
                    # Start the app in background
                    # nohup → keeps it running after the shell exits
                    # & → runs it in background
                    nohup node app.js &
                    
                    # Wait 5 seconds for the app to fully start
                    sleep 5
                    
                    # Verify the app is actually running before ZAP tries to scan it
                    curl -f http://localhost:3000 || echo "WARNING: App may not be running"
                '''
            }
        }

        // ─────────────────────────────────────────
        // STAGE 6: DAST — OWASP ZAP Baseline Scan
        // Runs against the live application
        // Finds: XSS, missing security headers, open redirects, etc.
        // ─────────────────────────────────────────
        stage('DAST - OWASP ZAP') {
            steps {
                echo '=== Stage 6: DAST — OWASP ZAP Dynamic Scan ==='
                sh '''
                    # ZAP Baseline scan
                    # -t → target URL
                    # -r → HTML report output file
                    # -I → ignore warnings (exit code 0 even if warnings found)
                    # || true → don't fail the pipeline, just capture findings
                    zap.sh -cmd \
                        -port 8090 \
                        -quickurl $TARGET_URL \
                        -quickprogress \
                        -quickout $(pwd)/zap-report.html || true
                    
                    echo "ZAP scan complete. Report saved to zap-report.html"
                    
                    # Count alerts from the report
                    echo "=== ZAP Alert Summary ==="
                    egrep -o 'High|Medium|Low|Informational' zap-report.html | sort | uniq -c || echo "Could not parse ZAP report"
                '''
            }
        }

        // ─────────────────────────────────────────
        // STAGE 7: Stop the app
        // ─────────────────────────────────────────
        stage('Stop App') {
            steps {
                echo '=== Stage 7: Stopping vulnerable app ==='
                sh 'pkill -f "node app.js" || true'
            }
        }

        // ─────────────────────────────────────────
        // STAGE 8: Archive all reports
        // Stores findings in Jenkins for audit trail
        // ─────────────────────────────────────────
        stage('Archive Reports') {
            steps {
                echo '=== Stage 8: Archiving security reports ==='
                
                // Archive JSON files as build artifacts
                archiveArtifacts artifacts: '*.json, *.html', allowEmptyArchive: true
                
                // Publish ZAP HTML report in Jenkins UI
                publishHTML([
                    allowMissing: true,
                    alwaysLinkToLastBuild: true,
                    keepAll: true,
                    reportDir: '.',
                    reportFiles: 'zap-report.html',
                    reportName: 'ZAP DAST Report',
                    reportTitles: 'OWASP ZAP Security Report'
                ])
            }
        }
    }

    // ─────────────────────────────────────────
    // Post-build: Always print a summary regardless of success/failure
    // ─────────────────────────────────────────
    post {
        always {
            echo '=== Pipeline Complete ==='
            echo 'Security artifacts archived. Check Jenkins for full reports.'
        }
        failure {
            echo 'Pipeline FAILED — review stage logs above for details.'
        }
        success {
            echo 'Pipeline PASSED — all security scan stages completed.'
        }
    }
}
