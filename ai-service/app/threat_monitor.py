"""
CyberGuard AI — Cyber Threat Monitoring Module
Detects brute force, DDoS patterns, and suspicious IP behavior
"""
import time
from collections import defaultdict

# In-memory tracking (use Redis in production)
_login_attempts = defaultdict(list)   # ip -> [timestamps]
_api_hits = defaultdict(list)         # ip -> [timestamps]
_failed_logins = defaultdict(int)     # ip -> count


class ThreatMonitor:
    """Monitors and detects cyber threats in real-time."""

    # Thresholds
    BRUTE_FORCE_MAX = 10          # max login attempts per window
    BRUTE_FORCE_WINDOW = 300      # 5 minutes
    DDOS_MAX_HITS = 100           # max API hits per window
    DDOS_WINDOW = 60              # 1 minute
    RATE_LIMIT_THRESHOLD = 50     # suspicious if > 50 hits/min

    def analyze_request(self, ip_address, request_type='api', endpoint=''):
        """
        Analyze an incoming request for threat patterns.
        Returns: dict with threats, risk_level, recommendations
        """
        now = time.time()
        threats = []

        if request_type == 'login':
            threats.extend(self._check_brute_force(ip_address, now))
        threats.extend(self._check_ddos(ip_address, now))
        threats.extend(self._check_rate_limit(ip_address, now))

        # Determine overall risk
        risk_level = 'low'
        if len(threats) >= 3:
            risk_level = 'critical'
        elif len(threats) >= 2:
            risk_level = 'high'
        elif len(threats) >= 1:
            risk_level = 'medium'

        recommendations = []
        if risk_level in ('critical', 'high'):
            recommendations.append(f'Block IP {ip_address} immediately')
            recommendations.append('Enable CAPTCHA for this IP')
        elif risk_level == 'medium':
            recommendations.append(f'Rate-limit IP {ip_address}')
            recommendations.append('Increase monitoring')

        return {
            'ip_address': ip_address,
            'threats': threats,
            'risk_level': risk_level,
            'total_threats': len(threats),
            'recommendations': recommendations,
            'should_block': risk_level in ('critical', 'high'),
            'timestamp': now,
        }

    def _check_brute_force(self, ip, now):
        """Detect brute force login attempts."""
        threats = []
        _login_attempts[ip].append(now)
        # Clean old entries
        _login_attempts[ip] = [t for t in _login_attempts[ip] if now - t < self.BRUTE_FORCE_WINDOW]

        count = len(_login_attempts[ip])
        if count >= self.BRUTE_FORCE_MAX:
            threats.append({
                'type': 'brute_force',
                'detail': f'{count} login attempts in {self.BRUTE_FORCE_WINDOW}s',
                'severity': 'high',
            })
        elif count >= self.BRUTE_FORCE_MAX // 2:
            threats.append({
                'type': 'suspicious_login',
                'detail': f'{count} login attempts detected',
                'severity': 'medium',
            })
        return threats

    def _check_ddos(self, ip, now):
        """Detect DDoS-like patterns."""
        threats = []
        _api_hits[ip].append(now)
        _api_hits[ip] = [t for t in _api_hits[ip] if now - t < self.DDOS_WINDOW]

        count = len(_api_hits[ip])
        if count >= self.DDOS_MAX_HITS:
            threats.append({
                'type': 'ddos_pattern',
                'detail': f'{count} requests in {self.DDOS_WINDOW}s from {ip}',
                'severity': 'critical',
            })
        return threats

    def _check_rate_limit(self, ip, now):
        """Check for rate limit violations."""
        threats = []
        recent = [t for t in _api_hits.get(ip, []) if now - t < 60]
        if len(recent) >= self.RATE_LIMIT_THRESHOLD:
            threats.append({
                'type': 'rate_limit_exceeded',
                'detail': f'{len(recent)} requests/min from {ip}',
                'severity': 'medium',
            })
        return threats

    def record_failed_login(self, ip):
        """Track failed login attempts."""
        _failed_logins[ip] += 1
        if _failed_logins[ip] >= 5:
            return {'blocked': True, 'reason': f'{_failed_logins[ip]} failed attempts'}
        return {'blocked': False}

    def get_threat_summary(self):
        """Return current threat monitoring summary."""
        now = time.time()
        active_ips = len([ip for ip in _api_hits if any(now - t < 300 for t in _api_hits[ip])])
        return {
            'active_monitored_ips': active_ips,
            'blocked_ips': len([ip for ip, count in _failed_logins.items() if count >= 5]),
            'total_login_tracking': len(_login_attempts),
        }


# Singleton
threat_monitor = ThreatMonitor()
