"""
SmartPFE - Script d'importation automatique en masse vers Jira Cloud (REST API v3)
Permet de créer tous les Epics et User Stories depuis docs/jira_import_smartpfe.csv
sans avoir à saisir les tickets un par un manuellement.

Usage :
  set JIRA_URL=https://votre-domaine.atlassian.net
  set JIRA_EMAIL=votre.email@universite.ma
  set JIRA_API_TOKEN=votre_token_atlassian
  set JIRA_PROJECT_KEY=SPFE
  python docs/jira_bulk_push.py [--dry-run]
"""

import base64
import csv
import json
import os
import sys
import urllib.error
import urllib.request

CSV_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "jira_import_smartpfe.csv")


def jira_request(url, method, headers, payload=None):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Erreur HTTP {e.code} sur {url}: {err_body}") from e


def to_adf(text: str) -> dict:
    """Convertit un texte simple en Atlassian Document Format (ADF) requis par l'API v3."""
    return {
        "type": "doc",
        "version": 1,
        "content": [
            {
                "type": "paragraph",
                "content": [{"type": "text", "text": text or "Voir cahier des charges SmartPFE."}],
            }
        ],
    }


def main():
    dry_run = "--dry-run" in sys.argv
    jira_url = os.environ.get("JIRA_URL", "").rstrip("/")
    email = os.environ.get("JIRA_EMAIL", "")
    token = os.environ.get("JIRA_API_TOKEN", "")
    project_key = os.environ.get("JIRA_PROJECT_KEY", "SPFE")

    if not dry_run and (not jira_url or not email or not token):
        print("Variables requises manquantes : JIRA_URL, JIRA_EMAIL, JIRA_API_TOKEN (ou lancez avec --dry-run).")
        sys.exit(1)

    auth_b64 = base64.b64encode(f"{email}:{token}".encode("utf-8")).decode("utf-8")
    headers = {
        "Authorization": f"Basic {auth_b64}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    with open(CSV_PATH, encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    epics = [r for r in rows if r["Issue Type"] == "Epic"]
    children = [r for r in rows if r["Issue Type"] != "Epic"]

    id_to_jira_key = {}

    print(f"=== Import SmartPFE -> Jira ({project_key}) | {len(epics)} Epics, {len(children)} Stories ===")
    if dry_run:
        print("[MODE DRY-RUN] Aucun appel réseau ne sera effectué.\n")

    # 1. Créer d'abord tous les Epics
    for idx, row in enumerate(epics, start=1):
        labels = [lbl.strip() for lbl in row["Labels"].split(";") if lbl.strip()]
        payload = {
            "fields": {
                "project": {"key": project_key},
                "summary": row["Summary"],
                "description": to_adf(row["Description"]),
                "issuetype": {"name": "Epic"},
                "priority": {"name": row["Priority"] or "High"},
                "labels": labels,
            }
        }
        if dry_run:
            fake_key = f"{project_key}-{idx}"
            id_to_jira_key[row["Issue Id"]] = fake_key
            print(f"[DRY-RUN] Epic {fake_key}: {row['Summary']}")
        else:
            res = jira_request(f"{jira_url}/rest/api/3/issue", "POST", headers, payload)
            key = res["key"]
            id_to_jira_key[row["Issue Id"]] = key
            print(f"[OK] Epic créé : {key} -> {row['Summary']}")

    # 2. Créer ensuite toutes les Stories liées à leur Epic parent
    for offset, row in enumerate(children, start=len(epics) + 1):
        labels = [lbl.strip() for lbl in row["Labels"].split(";") if lbl.strip()]
        if row["Sprint"]:
            labels.append(row["Sprint"].replace(" ", "_"))
        parent_key = id_to_jira_key.get(row["Parent Id"])

        payload = {
            "fields": {
                "project": {"key": project_key},
                "summary": row["Summary"],
                "description": to_adf(row["Description"]),
                "issuetype": {"name": row["Issue Type"]},
                "priority": {"name": row["Priority"] or "Medium"},
                "labels": labels,
            }
        }
        if parent_key:
            payload["fields"]["parent"] = {"key": parent_key}

        if dry_run:
            print(f"[DRY-RUN] Story {project_key}-{offset} (Parent: {parent_key}): {row['Summary']}")
        else:
            res = jira_request(f"{jira_url}/rest/api/3/issue", "POST", headers, payload)
            print(f"[OK] Story créée : {res['key']} (Parent: {parent_key}) -> {row['Summary']}")

    print("\nTerminé ! Tous les tickets SmartPFE ont été traités.")


if __name__ == "__main__":
    main()
