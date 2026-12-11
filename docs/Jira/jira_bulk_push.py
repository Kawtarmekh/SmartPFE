"""
SmartPFE - Synchronisation Scrum COMPLETE vers Jira Cloud (Spec PFE 15 points)
Lit docs/jira_smartpfe_spec.json et cree / synchronise automatiquement :
  - Versions / Releases : v1.0 (MVP) et v2.0 (Ameliorations)
  - Composants (si supportes par le type de projet) + labels normalises
  - 4 Sprints avec objectifs et dates (Sprint 0 S5-S6 -> Sprint 3 S11-S12)
  - 16 Epics complets
  - User Stories ("En tant que... je veux... afin de..." + criteres d'acceptation + Fibonacci)
  - Tasks, Spikes, Bugs, Risques et Sous-taches
  - Dependances "Blocks / Relates" entre tickets
  - Affectation automatique aux membres (Kawtar, Afaf, Imane) s'ils sont invites

Usage PowerShell :
  # Pour repartir a zero depuis votre projet SPFE (supprime anciens tickets/sprints puis insere tout) :
  python docs/jira_bulk_push.py --reset-all

  # Pour synchroniser sans supprimer :
  python docs/jira_bulk_push.py
"""

import base64
import getpass
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SPEC_PATH = os.path.join(BASE_DIR, "jira_smartpfe_spec.json")
LOG_PATH = os.path.join(BASE_DIR, "jira_last_run.log")

DEFAULT_JIRA_URL = "https://mekhfiouikawtar.atlassian.net"
DEFAULT_PROJECT_KEY = "SPFE"
DEFAULT_EMAIL = "mekhfioui.kawtar@gmail.com"

_LOG_FILE = None


def log(msg: str):
    print(msg)
    if _LOG_FILE is not None:
        _LOG_FILE.write(msg + "\n")
        _LOG_FILE.flush()


def jira_request(url, method, headers, payload=None):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw.strip() else {}
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {e.code} sur {method} {url}: {err_body}") from e


def to_adf(description: str, acceptance: str = "", extra_note: str = "") -> dict:
    blocks = []
    for line in (description or "").split("\n"):
        if line.strip():
            blocks.append({"type": "paragraph", "content": [{"type": "text", "text": line.strip()}]})
    if acceptance:
        blocks.append({"type": "paragraph", "content": [{"type": "text", "text": "Critères d'acceptation :", "marks": [{"type": "strong"}]}]})
        for line in acceptance.split("\n"):
            if line.strip():
                blocks.append({"type": "paragraph", "content": [{"type": "text", "text": line.strip()}]})
    if extra_note:
        blocks.append({"type": "paragraph", "content": [{"type": "text", "text": extra_note}]})
    if not blocks:
        blocks.append({"type": "paragraph", "content": [{"type": "text", "text": "Voir cahier des charges SmartPFE."}]})
    return {"type": "doc", "version": 1, "content": blocks}


def normalize_label(text: str) -> str:
    replacements = {
        " ": "-", "é": "e", "è": "e", "ê": "e", "à": "a", "ù": "u", "ô": "o", "ç": "c",
        "É": "E", "È": "E", "À": "A", "Ô": "O", "Ç": "C",
    }
    res = text.strip()
    for k, v in replacements.items():
        res = res.replace(k, v)
    return res


def detect_project_metadata(jira_url, project_key, headers):
    proj = jira_request(f"{jira_url}/rest/api/3/project/{project_key}", "GET", headers)
    issue_types = proj.get("issueTypes", [])

    type_map = {}
    id_to_cat = {}
    for it in issue_types:
        name_l = it["name"].lower()
        if it.get("subtask"):
            type_map["Sub-task"] = it["id"]
            id_to_cat[it["id"]] = "Sub-task"
        elif "epic" in name_l or "épopée" in name_l or "epopee" in name_l:
            type_map["Epic"] = it["id"]
            id_to_cat[it["id"]] = "Epic"
        elif "story" in name_l or "récit" in name_l or "user story" in name_l:
            type_map["Story"] = it["id"]
            id_to_cat[it["id"]] = "Story"
        elif "bug" in name_l or "bogue" in name_l or "anomalie" in name_l:
            type_map["Bug"] = it["id"]
            id_to_cat[it["id"]] = "Bug"
        elif "spike" in name_l or "recherche" in name_l:
            type_map["Spike"] = it["id"]
            id_to_cat[it["id"]] = "Spike"
        elif "task" in name_l or "tâche" in name_l or "tache" in name_l:
            type_map["Task"] = it["id"]
            id_to_cat[it["id"]] = "Task"

    if "Story" not in type_map and "Task" in type_map:
        type_map["Story"] = type_map["Task"]
    if "Sub-task" not in type_map and "Task" in type_map:
        type_map["Sub-task"] = type_map["Task"]
    if "Bug" not in type_map and "Task" in type_map:
        type_map["Bug"] = type_map["Task"]
    if "Spike" not in type_map and "Task" in type_map:
        type_map["Spike"] = type_map["Task"]

    fields = jira_request(f"{jira_url}/rest/api/3/field", "GET", headers)
    story_points_field = None
    epic_name_field = None
    sprint_field = None
    for f in fields:
        fname = (f.get("name") or "").lower()
        custom = (f.get("schema") or {}).get("custom", "")
        if "story point" in fname or "points d'histoire" in fname:
            if story_points_field is None or fname == "story points":
                story_points_field = f["id"]
        if fname == "epic name" or "gh-epic-label" in custom:
            epic_name_field = f["id"]
        if "gh-sprint" in custom or fname == "sprint":
            if sprint_field is None or "gh-sprint" in custom:
                sprint_field = f["id"]

    priorities = jira_request(f"{jira_url}/rest/api/3/priority", "GET", headers)
    prio_map = {}
    for p in priorities:
        pn = p["name"].lower()
        if "highest" in pn or "plus haute" in pn or "plus élevée" in pn or "critique" in pn:
            prio_map["Highest"] = p["id"]
        elif "high" in pn or "haute" in pn or "élevée" in pn:
            prio_map["High"] = p["id"]
        elif "medium" in pn or "moyenne" in pn or "normal" in pn:
            prio_map["Medium"] = p["id"]
        elif "low" in pn or "basse" in pn or "faible" in pn:
            prio_map["Low"] = p["id"]

    boards = jira_request(f"{jira_url}/rest/agile/1.0/board?projectKeyOrId={project_key}", "GET", headers)
    board_id = None
    for b in boards.get("values", []):
        if b.get("type") == "scrum":
            board_id = b["id"]
            break
    if not board_id and boards.get("values"):
        board_id = boards["values"][0]["id"]

    # Recherche des membres assignables (Kawtar, Afaf, Imane)
    role_to_account = {}
    try:
        users = jira_request(f"{jira_url}/rest/api/3/user/assignable/search?project={project_key}&maxResults=50", "GET", headers)
        for u in users:
            dname = (u.get("displayName") or "").lower()
            aid = u.get("accountId")
            if not aid:
                continue
            if "kawtar" in dname or "mekh" in dname:
                role_to_account["Scrum Master"] = aid
            elif "afaf" in dname or "amghar" in dname:
                role_to_account["Product Owner"] = aid
            elif "imane" in dname or "hassani" in dname:
                role_to_account["QA / DevOps"] = aid
    except Exception:
        pass

    return {
        "project_id": proj.get("id"),
        "type_map": type_map,
        "id_to_cat": id_to_cat,
        "sp_field": story_points_field,
        "epic_name_field": epic_name_field,
        "sprint_field": sprint_field,
        "prio_map": prio_map,
        "board_id": board_id,
        "role_to_account": role_to_account,
    }


def ensure_versions(jira_url, project_key, project_id, versions, headers):
    version_map = {}
    try:
        existing = jira_request(f"{jira_url}/rest/api/3/project/{project_key}/versions", "GET", headers)
        for v in existing:
            version_map[v["name"]] = v["id"]
        for v in versions:
            if v["name"] not in version_map:
                created = jira_request(
                    f"{jira_url}/rest/api/3/version",
                    "POST",
                    headers,
                    {
                        "name": v["name"],
                        "description": v.get("description", ""),
                        "projectId": int(project_id) if project_id else None,
                        "project": project_key,
                    },
                )
                version_map[v["name"]] = created["id"]
                log(f"  [OK] Version créée : {v['name']}")
    except Exception as e:
        log(f"  [INFO] Versions ignorées ou non supportées ({e})")
    return version_map


def ensure_components(jira_url, project_key, components, headers):
    comp_map = {}
    try:
        existing = jira_request(f"{jira_url}/rest/api/3/project/{project_key}/components", "GET", headers)
        for c in existing:
            comp_map[c["name"]] = c["id"]
        for cname in components:
            if cname not in comp_map:
                created = jira_request(
                    f"{jira_url}/rest/api/3/component",
                    "POST",
                    headers,
                    {"name": cname, "project": project_key},
                )
                comp_map[cname] = created["id"]
                log(f"  [OK] Composant créé : {cname}")
    except Exception:
        log("  [INFO] Composants natifs non activés sur ce projet -> ajoutés via labels.")
    return comp_map


def fetch_all_project_issues(jira_url, project_key, headers):
    issues = []
    next_token = None
    jql = urllib.parse.quote(f"project = {project_key} ORDER BY created ASC")
    while True:
        url = f"{jira_url}/rest/api/3/search/jql?jql={jql}&maxResults=100&fields=summary,issuetype,status,parent"
        if next_token:
            url += f"&nextPageToken={urllib.parse.quote(next_token)}"
        res = jira_request(url, "GET", headers)
        batch = res.get("issues", [])
        issues.extend(batch)
        next_token = res.get("nextPageToken")
        if not next_token or not batch:
            break
    return issues


def fetch_board_sprints(jira_url, board_id, headers, states=("future", "active")):
    if not board_id:
        return []
    sprints = []
    seen = set()
    for st in states:
        start_at = 0
        while True:
            res = jira_request(
                f"{jira_url}/rest/agile/1.0/board/{board_id}/sprint?state={st}&startAt={start_at}&maxResults=50",
                "GET",
                headers,
            )
            vals = res.get("values", [])
            for sp in vals:
                if sp["id"] not in seen:
                    seen.add(sp["id"])
                    sprints.append(sp)
            if res.get("isLast", True) or not vals:
                break
            start_at += len(vals)
    return sprints


def reset_project_and_sprints(jira_url, project_key, board_id, headers):
    log(f"\n[RESET] Nettoyage complet du projet {project_key} et des anciens sprints...")
    issues = fetch_all_project_issues(jira_url, project_key, headers)
    # Supprimer d'abord les non-epics puis les epics, ou utiliser deleteSubtasks=true
    for iss in reversed(issues):
        key = iss["key"]
        try:
            jira_request(f"{jira_url}/rest/api/3/issue/{key}?deleteSubtasks=true", "DELETE", headers)
            log(f"  - Ticket supprimé : {key}")
        except Exception as e:
            if "HTTP 404" in str(e):
                continue
            if "HTTP 403" in str(e):
                log("  [WARN] Droit 'Supprimer des tickets' absent (HTTP 403).")
                break
            log(f"  ! Erreur suppression {key}: {e}")

    for sp in fetch_board_sprints(jira_url, board_id, headers, states=("future", "active")):
        sp_id = sp["id"]
        sp_name = sp.get("name")
        try:
            jira_request(f"{jira_url}/rest/agile/1.0/sprint/{sp_id}", "DELETE", headers)
            log(f"  - Sprint supprimé : {sp_name} (ID {sp_id})")
        except Exception:
            if sp.get("state") == "active":
                try:
                    jira_request(f"{jira_url}/rest/agile/1.0/sprint/{sp_id}", "POST", headers, {"state": "closed"})
                    jira_request(f"{jira_url}/rest/agile/1.0/sprint/{sp_id}", "DELETE", headers)
                    log(f"  - Sprint actif fermé et supprimé : {sp_name}")
                except Exception:
                    pass


def ensure_spec_sprints(jira_url, board_id, spec_sprints, headers):
    if not board_id:
        return {}
    # Supprimer eventuels sprints vides parasites (ex: SPFE Sprint 1)
    target_names = {s["name"] for s in spec_sprints}
    for sp in fetch_board_sprints(jira_url, board_id, headers, states=("future", "active")):
        if sp["name"] not in target_names:
            try:
                chk = jira_request(f"{jira_url}/rest/agile/1.0/sprint/{sp['id']}/issue?maxResults=1", "GET", headers)
                if len(chk.get("issues", [])) == 0:
                    jira_request(f"{jira_url}/rest/agile/1.0/sprint/{sp['id']}", "DELETE", headers)
                    log(f"  - Sprint parasite vide supprimé : {sp['name']}")
            except Exception:
                pass

    existing = {sp["name"]: sp["id"] for sp in fetch_board_sprints(jira_url, board_id, headers, states=("future", "active"))}
    sprint_key_to_id = {}
    for s in spec_sprints:
        sname = s["name"]
        if sname in existing:
            sprint_key_to_id[s["key"]] = existing[sname]
            log(f"[OK] Sprint existant : {sname} (ID {existing[sname]})")
        else:
            sp = jira_request(
                f"{jira_url}/rest/agile/1.0/sprint",
                "POST",
                headers,
                {
                    "name": sname,
                    "originBoardId": board_id,
                    "goal": s.get("goal", ""),
                },
            )
            sprint_key_to_id[s["key"]] = sp["id"]
            log(f"[OK] Sprint créé : {sname} (ID {sp['id']})")
    return sprint_key_to_id


def create_issue_resilient(jira_url, headers, fields, optional_keys):
    payload_fields = dict(fields)
    for _ in range(len(optional_keys) + 1):
        try:
            return jira_request(f"{jira_url}/rest/api/3/issue", "POST", headers, {"fields": payload_fields})
        except RuntimeError as err:
            msg = str(err)
            removed = False
            for opt in list(optional_keys):
                if opt in payload_fields and (opt in msg or "screen" in msg.lower() or "HTTP 400" in msg):
                    payload_fields.pop(opt, None)
                    removed = True
                    break
            if not removed:
                raise
    return jira_request(f"{jira_url}/rest/api/3/issue", "POST", headers, {"fields": payload_fields})


def transition_to_category(jira_url, issue_key, target_cat, headers):
    name_fallbacks = {
        "new": {"to do", "à faire", "a faire", "backlog", "ouvert"},
        "indeterminate": {"in progress", "en cours"},
        "done": {"done", "terminé", "termine"},
    }
    try:
        tr = jira_request(f"{jira_url}/rest/api/3/issue/{issue_key}/transitions", "GET", headers)
        for t in tr.get("transitions", []):
            to_cat = (t.get("to") or {}).get("statusCategory", {}).get("key", "")
            tname = (t.get("name") or "").lower()
            if to_cat == target_cat or tname in name_fallbacks.get(target_cat, set()):
                jira_request(
                    f"{jira_url}/rest/api/3/issue/{issue_key}/transitions",
                    "POST",
                    headers,
                    {"transition": {"id": t["id"]}},
                )
                return True
    except Exception:
        pass
    return False


def detect_link_types(jira_url, headers):
    blocks_name = "Blocks"
    relates_name = "Relates"
    try:
        res = jira_request(f"{jira_url}/rest/api/3/issueLinkType", "GET", headers)
        for lt in res.get("issueLinkTypes", []):
            n = (lt.get("name") or "").lower()
            outw = (lt.get("outward") or "").lower()
            if "block" in n or "bloq" in n or "bloq" in outw:
                blocks_name = lt["name"]
            elif "relat" in n or "li" in outw:
                relates_name = lt["name"]
    except Exception:
        pass
    return blocks_name, relates_name


def prompt_if_missing():
    jira_url = os.environ.get("JIRA_URL", "").strip().rstrip("/")
    email = os.environ.get("JIRA_EMAIL", "").strip()
    token = os.environ.get("JIRA_API_TOKEN", "").strip()
    project_key = os.environ.get("JIRA_PROJECT_KEY", "").strip()

    if not jira_url:
        entered = input(f"URL Jira [{DEFAULT_JIRA_URL}] : ").strip().rstrip("/")
        jira_url = entered or DEFAULT_JIRA_URL
    if not email:
        entered = input(f"Email Atlassian [{DEFAULT_EMAIL}] : ").strip()
        email = entered or DEFAULT_EMAIL
    if not project_key:
        entered = input(f"Clé projet Jira [{DEFAULT_PROJECT_KEY}] : ").strip()
        project_key = entered or DEFAULT_PROJECT_KEY
    if not token:
        print("Créez un token sur : https://id.atlassian.com/manage-profile/security/api-tokens")
        token = getpass.getpass("Collez votre API Token Atlassian (masqué) puis Entrée : ").strip()

    return jira_url, email, token, project_key


def main():
    global _LOG_FILE
    dry_run = "--dry-run" in sys.argv
    reset_all = "--reset-all" in sys.argv
    mark_done = "--done" in sys.argv

    with open(SPEC_PATH, encoding="utf-8") as f:
        spec = json.load(f)

    epics = spec["epics"]
    items = spec["items"]
    subtasks_total = sum(len(it.get("subtasks", [])) for it in items)

    if dry_run:
        print("=== Spec Scrum SmartPFE -> Jira ===")
        print(f"    {len(spec['sprints'])} Sprints | {len(epics)} Epics | {len(items)} Stories/Tasks/Spikes/Bugs | {subtasks_total} Sous-tâches | {len(spec['dependencies'])} Dépendances")
        print("[MODE DRY-RUN] Validation JSON locale réussie (aucun appel réseau).")
        return

    _LOG_FILE = open(LOG_PATH, "w", encoding="utf-8")
    try:
        log("=== Import Scrum COMPLET SmartPFE -> Jira ===")
        log(f"    {len(spec['sprints'])} Sprints | {len(epics)} Epics | {len(items)} Tickets principaux | {subtasks_total} Sous-tâches")

        jira_url, email, token, project_key = prompt_if_missing()
        if not jira_url or not email or not token:
            log("ERREUR : URL, email ou token manquant.")
            sys.exit(1)

        auth_b64 = base64.b64encode(f"{email}:{token}".encode("utf-8")).decode("utf-8")
        headers = {
            "Authorization": f"Basic {auth_b64}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

        meta = detect_project_metadata(jira_url, project_key, headers)
        type_map = meta["type_map"]
        sp_field = meta["sp_field"]
        epic_name_field = meta["epic_name_field"]
        prio_map = meta["prio_map"]
        board_id = meta["board_id"]
        role_to_account = meta["role_to_account"]

        log(f"[INFO] Types : {type_map} | Board : {board_id} | Membres trouvés : {list(role_to_account.keys())}")

        if reset_all:
            reset_project_and_sprints(jira_url, project_key, board_id, headers)

        version_map = ensure_versions(jira_url, project_key, meta["project_id"], spec["versions"], headers)
        comp_map = ensure_components(jira_url, project_key, spec["components"], headers)
        sprint_map = ensure_spec_sprints(jira_url, board_id, spec["sprints"], headers)

        existing_issues = fetch_all_project_issues(jira_url, project_key, headers)
        existing_by_summary = {(iss.get("fields", {}).get("summary") or "").strip(): iss["key"] for iss in existing_issues}

        id_to_jira_key = {}
        sprint_buckets = {s["key"]: [] for s in spec["sprints"]}
        created_or_reused_keys = []

        # 1. Creation des 16 Epics
        log(f"\n--- 1/5 Synchronisation des {len(epics)} Epics ---")
        for ep in epics:
            summary = ep["summary"].strip()
            if summary in existing_by_summary:
                key = existing_by_summary[summary]
                id_to_jira_key[ep["id"]] = key
                created_or_reused_keys.append(key)
                log(f"  [REUSE] Epic {key} : {summary}")
                continue

            labels = [normalize_label(l) for l in ep.get("labels", [])]
            if ep.get("component"):
                labels.append(normalize_label(ep["component"]))
            fields = {
                "project": {"key": project_key},
                "summary": summary,
                "description": to_adf(ep.get("description", ""), extra_note=f"Product Goal : {spec['product_goal']}"),
                "issuetype": {"id": type_map["Epic"]},
                "labels": list(dict.fromkeys(labels)),
            }
            optional_keys = ["labels"]
            if ep.get("priority") in prio_map:
                fields["priority"] = {"id": prio_map[ep["priority"]]}
                optional_keys.append("priority")
            if epic_name_field:
                fields[epic_name_field] = summary[:60]
                optional_keys.append(epic_name_field)
            if ep.get("version") in version_map:
                fields["fixVersions"] = [{"id": version_map[ep["version"]]}]
                optional_keys.append("fixVersions")
            if ep.get("component") in comp_map:
                fields["components"] = [{"id": comp_map[ep["component"]]}]
                optional_keys.append("components")

            res = create_issue_resilient(jira_url, headers, fields, optional_keys)
            key = res["key"]
            id_to_jira_key[ep["id"]] = key
            created_or_reused_keys.append(key)
            log(f"  [NEW] Epic {key} : {summary}")

        # 2. Creation Stories / Tasks / Spikes / Bugs
        log(f"\n--- 2/5 Synchronisation des {len(items)} Stories, Tasks, Spikes et Bugs ---")
        for it in items:
            summary = it["summary"].strip()
            parent_key = id_to_jira_key.get(it["epic"])
            if summary in existing_by_summary:
                key = existing_by_summary[summary]
                id_to_jira_key[it["id"]] = key
                created_or_reused_keys.append(key)
                if it.get("sprint") in sprint_buckets:
                    sprint_buckets[it["sprint"]].append(key)
                log(f"  [REUSE] {it['type']} {key} : {summary}")
                continue

            itype_id = type_map.get(it["type"], type_map["Task"])
            labels = [normalize_label(l) for l in it.get("labels", [])]
            if it.get("component"):
                labels.append(normalize_label(it["component"]))
            if it["type"] in ("Spike", "Bug"):
                labels.append(it["type"].lower())

            extra = f"Rôle responsable : {it.get('role', 'Équipe')} | Composant : {it.get('component', 'Général')} | Version : {it.get('version', 'v1.0 (MVP)')}"
            fields = {
                "project": {"key": project_key},
                "summary": summary,
                "description": to_adf(it.get("description", ""), it.get("acceptance", ""), extra),
                "issuetype": {"id": itype_id},
                "labels": list(dict.fromkeys(labels)),
            }
            optional_keys = ["labels"]
            if parent_key:
                fields["parent"] = {"key": parent_key}
                optional_keys.append("parent")
            if it.get("priority") in prio_map:
                fields["priority"] = {"id": prio_map[it["priority"]]}
                optional_keys.append("priority")
            if sp_field and it.get("points") is not None:
                fields[sp_field] = float(it["points"])
                optional_keys.append(sp_field)
            if it.get("version") in version_map:
                fields["fixVersions"] = [{"id": version_map[it["version"]]}]
                optional_keys.append("fixVersions")
            if it.get("component") in comp_map:
                fields["components"] = [{"id": comp_map[it["component"]]}]
                optional_keys.append("components")
            if it.get("role") in role_to_account:
                fields["assignee"] = {"accountId": role_to_account[it["role"]]}
                optional_keys.append("assignee")

            res = create_issue_resilient(jira_url, headers, fields, optional_keys)
            key = res["key"]
            id_to_jira_key[it["id"]] = key
            created_or_reused_keys.append(key)
            if it.get("sprint") in sprint_buckets:
                sprint_buckets[it["sprint"]].append(key)
            log(f"  [NEW] {it['type']} {key} ({it.get('sprint') or 'Backlog'}) : {summary}")

        # 3. Affectation aux 4 Sprints
        log("\n--- 3/5 Affectation aux 4 Sprints (Sprint 0 -> Sprint 3) ---")
        for sp_key, keys in sprint_buckets.items():
            sp_id = sprint_map.get(sp_key)
            if sp_id and keys:
                for i in range(0, len(keys), 50):
                    jira_request(f"{jira_url}/rest/agile/1.0/sprint/{sp_id}/issue", "POST", headers, {"issues": keys[i:i + 50]})
                log(f"  [OK] {sp_key} (ID {sp_id}) : {len(keys)} ticket(s) affectés")

        # 4. Sous-taches
        log(f"\n--- 4/5 Synchronisation des {subtasks_total} Sous-tâches ---")
        for it in items:
            parent_key = id_to_jira_key.get(it["id"])
            for sub_sum in it.get("subtasks", []):
                if sub_sum in existing_by_summary:
                    created_or_reused_keys.append(existing_by_summary[sub_sum])
                    continue
                fields = {
                    "project": {"key": project_key},
                    "summary": sub_sum,
                    "description": to_adf(f"Sous-tâche technique pour {parent_key} ({it['summary']})."),
                    "issuetype": {"id": type_map["Sub-task"]},
                    "parent": {"key": parent_key},
                }
                res = create_issue_resilient(jira_url, headers, fields, [])
                created_or_reused_keys.append(res["key"])
                log(f"  [NEW] Sous-tâche {res['key']} (Parent: {parent_key}) : {sub_sum}")

        # 5. Liens de dependances (Blocks / Relates) + Statut
        log("\n--- 5/5 Dépendances (Blocks/Relates) & Vérification finale ---")
        blocks_type, relates_type = detect_link_types(jira_url, headers)
        for dep in spec.get("dependencies", []):
            inw = id_to_jira_key.get(dep["from"])
            outw = id_to_jira_key.get(dep["to"])
            if inw and outw:
                try:
                    jira_request(
                        f"{jira_url}/rest/api/3/issueLink",
                        "POST",
                        headers,
                        {"type": {"name": blocks_type}, "inwardIssue": {"key": inw}, "outwardIssue": {"key": outw}},
                    )
                    log(f"  [LINK] {inw} ({blocks_type}) -> {outw}")
                except Exception:
                    pass
        for it in items:
            src = id_to_jira_key.get(it["id"])
            for rel_id in it.get("relates_to", []):
                dst = id_to_jira_key.get(rel_id)
                if src and dst:
                    try:
                        jira_request(
                            f"{jira_url}/rest/api/3/issueLink",
                            "POST",
                            headers,
                            {"type": {"name": relates_type}, "inwardIssue": {"key": src}, "outwardIssue": {"key": dst}},
                        )
                        log(f"  [LINK] {src} ({relates_type}) -> {dst}")
                    except Exception:
                        pass

        target_cat = "done" if mark_done else "new"
        for k in created_or_reused_keys:
            transition_to_category(jira_url, k, target_cat, headers)

        log("\n--- État final dans Jira ---")
        for s in spec["sprints"]:
            sp_id = sprint_map.get(s["key"])
            if sp_id:
                chk = jira_request(f"{jira_url}/rest/agile/1.0/sprint/{sp_id}/issue?maxResults=100&fields=key", "GET", headers)
                log(f"  * {s['name']} (ID {sp_id}) : {len(chk.get('issues', []))} ticket(s)")

        log("\n============================================================")
        log("SUCCES COMPLET ! Rechargez (F5) Jira pour voir vos 4 Sprints,")
        log("16 Epics, Versions v1.0/v2.0 et votre Product Backlog complet !")
        log("============================================================")
    finally:
        if _LOG_FILE is not None:
            _LOG_FILE.close()
            _LOG_FILE = None


if __name__ == "__main__":
    main()
