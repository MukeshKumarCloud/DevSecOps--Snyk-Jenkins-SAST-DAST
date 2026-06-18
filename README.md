# DevSecOps Jenkins Pipeline — SAST/DAST/SCA Integration

## Project Overview

End-to-end DevSecOps pipeline integrating shift-left security scanning into a Jenkins CI/CD workflow.
Demonstrates SAST, SCA, and DAST scanning against a deliberately vulnerable Node.js application.

**Tools Used:** Jenkins · Snyk Code (SAST) · Snyk Open Source (SCA) · OWASP ZAP (DAST)  
**Target App:** Deliberately vulnerable Node.js/Express application  
**Environment:** Fedora 42 · Jenkins LTS · Docker-free lab setup

---

## Pipeline Architecture
```
GitHub Push

↓

Jenkins Pipeline (Jenkinsfile)

├── Stage 1: Checkout

├── Stage 2: Build (npm install)

├── Stage 3: SAST → Snyk Code (source code static analysis)

├── Stage 4: SCA  → Snyk Open Source (dependency vulnerability scan)

├── Stage 5: Start Application

├── Stage 6: DAST → OWASP ZAP (runtime web vulnerability scan)

├── Stage 7: Stop Application

└── Stage 8: Archive Reports
```
---

## Vulnerability Findings — Before vs After

### SAST — Snyk Code (Source Code)

| Issue | Severity | Location | Status |
|---|---|---|---|
| Hardcoded AWS Secret Key | HIGH | app.js:8 | ⚠️ Intentional (lab) |
| Hardcoded API Token | HIGH | app.js:9 | ⚠️ Intentional (lab) |
| SQL Injection via string concat | HIGH | app.js:17 | ⚠️ Intentional (lab) |
| Use of `eval()` | HIGH | app.js:35 | ⚠️ Intentional (lab) |
| Reflected XSS | MEDIUM | app.js:25 | ⚠️ Intentional (lab) |

### SCA — Snyk Open Source (Dependencies)

| Before Fix | After Fix (lodash and serialize-javascript upgrade) |
|---|---|
| [59] total vulnerabilities | [44] total vulnerabilities |
| [2] Critical | [2] Critical |
| [26] High | [17] High |
| [28] Medium | [22] Medium |

**Key finding:** `lodash@4.17.4` — CVE-2019-10744 (Prototype Pollution, CVSS 9.8)  
**Remediation:** Upgraded to `lodash@4.17.21`

### DAST — OWASP ZAP (Runtime)

| Alert | Risk Level | CWE |
|---|---|---|
| Missing X-Content-Type-Options header | LOW | CWE-693 |
| Missing X-Frame-Options header | MEDIUM | CWE-1021 |
| Cross-Site Scripting (Reflected) | HIGH | CWE-79 |
| [10] High | [7] Medium | [9] Low |

---

## Jenkins Pipeline Output

### Build Console Log (Key Stages)

**SAST Stage:**

```
=== Stage 3: SAST — Snyk Code Static Analysis ===
[Pipeline] sh
+ snyk auth ****

Your account has been authenticated. Snyk is now ready to be used.

+ snyk code test --severity-threshold=medium --json
+ true
+ echo '=== SAST Findings Summary ==='
=== SAST Findings Summary ===
+ python3 -c '
import json, sys
data = json.load(sys.stdin)
runs = data.get('\''runs'\'', [])
if runs:
    results = runs[0].get('\''results'\'', [])
    print(f'\''Total SAST issues found: {len(results)}'\'')
    for r in results:
        level = r.get('\''level'\'', '\''unknown'\'')
        msg = r.get('\''message'\'', {}).get('\''text'\'', '\''No message'\'')[:100]
        print(f'\''  [{level.upper()}] {msg}'\'')
else:
    print('\''No SAST results structure found — check snyk-sast-results.json'\'')
'
+ cat snyk-sast-results.json
Total SAST issues found: 11
  [ERROR] Unsanitized input from the HTTP request body flows into eval, where it is executed as JavaScript cod
  [WARNING] Disable X-Powered-By header for your Express app (consider using Helmet middleware), because it expo
  [ERROR] Avoid hardcoding values that are meant to be secret. Found a hardcoded string used in here.
  [ERROR] Avoid hardcoding values that are meant to be secret. Found a hardcoded string used in here.
  [ERROR] Avoid hardcoding values that are meant to be secret. Found a hardcoded string used in here.
  [WARNING] Do not hardcode passwords in code. Found hardcoded password used in DB_PASSWORD.
  [WARNING] Expensive operation (a file system operation) is performed by an endpoint handler which does not use
  [ERROR] Unsanitized input from an HTTP parameter flows into fs.readFileSync, where it is used as a path. Thi
  [ERROR] Unsanitized input from an HTTP parameter flows into send, where it is used to render an HTML page re
  [ERROR] Unsanitized input from an HTTP parameter flows into send, where it is used to render an HTML page re
  [ERROR] Unsanitized input from an HTTP parameter flows into send, where it is used to render an HTML page re
[Pipeline] }
[Pipeline] // stage
[Pipeline] stage
[Pipeline] { (SCA - Snyk Open Source)
[Pipeline] echo
```

**SCA Stage:**
```
=== Stage 4: SCA — Snyk Open Source Dependency Scan ===
[Pipeline] sh
+ snyk test --json
+ true
+ echo '=== SCA Dependency Findings ==='
=== SCA Dependency Findings ===
+ cat snyk-sca-results.json
+ python3 -c '
import json, sys
data = json.load(sys.stdin)
vulns = data.get('\''vulnerabilities'\'', [])
print(f'\''Total dependency vulnerabilities: {len(vulns)}'\'')
severity_counts = {}
for v in vulns:
    sev = v.get('\''severity'\'', '\''unknown'\'')
    severity_counts[sev] = severity_counts.get(sev, 0) + 1
for sev, count in sorted(severity_counts.items()):
    print(f'\''  {sev.upper()}: {count}'\'')
'
Total dependency vulnerabilities: 59
  CRITICAL: 2
  HIGH: 26
  LOW: 3
  MEDIUM: 28
[Pipeline] }
[Pipeline] // stage
[Pipeline] stage
[Pipeline] { (Start App for DAST)
[Pipeline] echo
```

**DAST Stage:**
```
=== Stage 6: DAST — OWASP ZAP Dynamic Scan ===
[Pipeline] sh
++ pwd
+ zap.sh -cmd -port 8090 -quickurl http://localhost:3000 -quickprogress -quickout /var/lib/jenkins/workspace/DevDecOps-SAST-DAST-Pipeline/zap-report.html
Found Java version 21.0.6
Available memory: 8421 MB
Using JVM args: -Xmx2105m
No check for updates for over 3 month - add-ons may well be out of date
Accessing URL
Using traditional spider
Active scanning
[                    ] 1% |
[=                   ] 7% /
[===                 ] 15% -
[====                ] 23% \
[=====               ] 27% |
[=======             ] 36% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[=======             ] 37% -
[=======             ] 37% \
[=======             ] 37% |
[=======             ] 37% /
[========            ] 43% -
[=========           ] 48% \
[===========         ] 55% |
[===========         ] 59% /
[============        ] 61% -
[==============      ] 73% \
[================    ] 84% |
[==================  ] 94% /
[====================] 100% 
Attack complete
Writing results to /var/lib/jenkins/workspace/DevDecOps-SAST-DAST-Pipeline/zap-report.html
+ echo 'ZAP scan complete. Report saved to zap-report.html'
ZAP scan complete. Report saved to zap-report.html
+ echo '=== ZAP Alert Summary ==='
=== ZAP Alert Summary ===
+ egrep -o 'High|Medium|Low|Informational' zap-report.html
+ sort
+ uniq -c
egrep: warning: egrep is obsolescent; using grep -E
     10 High
      8 Informational
      9 Low
      7 Medium
[Pipeline] }
[Pipeline] // stage
[Pipeline] stage
[Pipeline] { (Stop App)
[Pipeline] echo
```

---

## Security Vulnerabilities Introduced (Intentionally)

This application was built with the following deliberate weaknesses for scanning purposes:

| Vulnerability | Type | Tool That Detected It |
|---|---|---|
| Hardcoded credentials (AWS key, API token) | SAST | Snyk Code |
| SQL Injection | SAST | Snyk Code |
| Reflected XSS | SAST + DAST | Snyk Code + ZAP |
| Path Traversal | SAST | Snyk Code |
| Unsafe `eval()` usage | SAST | Snyk Code |
| Prototype Pollution (lodash CVE-2019-10744) | SCA | Snyk Open Source |
| SSRF (axios CVE) | SCA | Snyk Open Source |
| Missing security headers | DAST | OWASP ZAP |

---

## CIS / OWASP Mapping

| Finding | OWASP Top 10 | CIS Control |
|---|---|---|
| Hardcoded secrets | A02:2021 Cryptographic Failures | CIS Control 3.11 |
| SQL Injection | A03:2021 Injection | CIS Control 16 |
| XSS | A03:2021 Injection | CIS Control 16 |
| Vulnerable dependencies | A06:2021 Vulnerable Components | CIS Control 7.3 |

---

## How to Reproduce

```bash
# 1. Clone the repo
git clone https://github.com/MukeshKumarCloud/devsecops-jenkins-sast-dast.git
cd devsecops-jenkins-sast-dast

# 2. Install dependencies
npm install

# 3. Run SAST manually
snyk auth YOUR_SNYK_TOKEN
snyk code test

# 4. Run SCA manually
snyk test

# 5. Run the app for DAST
node app.js &
zap.sh -cmd -quickurl http://localhost:3000 -quickout zap-report.html
```

---

## Author

**Mukesh Kumar** — Senior Cloud Security & Operations Engineer  
GitHub: [MukeshKumarCloud](https://github.com/MukeshKumarCloud)  
Certifications: CCSP · AWS SAA · ISC2 CC · RHCSA

## Future Improvements

- [ ] Block PR merges on HIGH/CRITICAL Snyk findings (enforce pipeline as a security gate)
- [ ] Run ZAP active scan (currently baseline/passive only)
- [ ] Containerize Jenkins agents and ZAP using Docker
- [ ] Integrate Semgrep as a second SAST engine for comparison
- [ ] Add Slack/email notification on critical findings
