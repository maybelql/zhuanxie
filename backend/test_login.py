import urllib.request
import json

try:
    req = urllib.request.Request(
        'http://localhost:8000/api/v1/auth/login',
        data=json.dumps({'email':'admin@patent.com','password':'admin'}).encode(),
        headers={'Content-Type':'application/json'}
    )
    resp = urllib.request.urlopen(req, timeout=10)
    print(json.dumps(json.loads(resp.read()), indent=2, ensure_ascii=False))
except Exception as e:
    print(f"Error: {e}")
