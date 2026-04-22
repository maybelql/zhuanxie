import urllib.request
import json

BASE = "http://localhost:8000"
API = "http://localhost:8000/api/v1"

def req(method, path, data=None, headers=None):
    url = f"{BASE}{path}" if path.startswith("/health") or path.startswith("/cache") else f"{API}{path}"
    h = headers or {}
    if data and isinstance(data, dict):
        data = json.dumps(data).encode()
        h["Content-Type"] = "application/json"
    r = urllib.request.Request(url, data=data, headers=h, method=method)
    try:
        resp = urllib.request.urlopen(r, timeout=10)
        return json.loads(resp.read())
    except urllib.error.HTTPError as e:
        return {"error": e.code, "detail": e.read().decode()}

# 1. Login
login = req("POST", "/auth/login", {"email":"admin@patent.com","password":"admin"})
token = login["tokens"]["access_token"]
headers = {"Authorization": f"Bearer {token}"}
print("Login OK, token obtained")

# 2. Cache stats (direct on root)
cache = req("GET", "/cache/stats")
print(f"Cache stats: {cache}")

# 3. List projects
projects = req("GET", "/projects/", headers=headers)
print(f"Projects: {len(projects)} items")

# 4. Create project (trailing slash to avoid 307)
proj = req("POST", "/projects/", {"title":"测试项目-语义缓存"}, headers)
print(f"Create project response: {proj}")
if "id" in proj:
    print(f"Created project: {proj['id']}")

# 5. Health
health = req("GET", "/health")
print(f"Health: {health}")
