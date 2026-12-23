#!/usr/bin/env python3
"""Dependabot watchdog: surface PRs that automation cannot finish.

Classifies every open Dependabot PR and maintains a single tracking issue
(assigned to the configured human, when assignable) listing the
ones needing a human:

  - excluded-by-policy : labelled `needs-human-review` by the automerge
                         workflow (production minor, major, Docker bump)
  - stalled-failing    : required checks failing on the current head
  - stalled-conflict   : merge conflicts Dependabot has not resolved
  - stalled-automerge  : green and old, but auto-merge never landed it

The tracking issue body is rewritten each run; a comment (which notifies
the assignee) is posted only when the set of PRs/reasons changes. When
nothing needs a human, the issue is closed. `--dry-run` prints the
classification without writing anything.
"""

import argparse
import hashlib
import json
import subprocess
import sys
from datetime import datetime, timezone

TITLE = "Dependabot PRs needing human review"
LABEL = "dependabot-watchdog"
MARKER = "<!-- dependabot-watchdog-fingerprint:"


def gh(*args, input_text=None):
    result = subprocess.run(
        ["gh", *args], capture_output=True, text=True, input=input_text
    )
    if result.returncode != 0:
        raise RuntimeError(f"gh {' '.join(args)} failed: {result.stderr.strip()}")
    return result.stdout


def gh_json(*args):
    return json.loads(gh(*args) or "null")


def classify(pr, now):
    labels = {label["name"] for label in pr.get("labels", [])}
    created = datetime.fromisoformat(pr["createdAt"].replace("Z", "+00:00"))
    age_days = (now - created).days
    rollup = pr.get("statusCheckRollup") or []
    failing = [
        c.get("name") or c.get("context") or "check"
        for c in rollup
        if (c.get("conclusion") or c.get("state") or "").upper()
        in {"FAILURE", "ERROR", "TIMED_OUT", "ACTION_REQUIRED"}
    ]
    reasons = []
    if "needs-human-review" in labels:
        reasons.append("excluded-by-policy")
    if pr.get("mergeable") == "CONFLICTING":
        reasons.append("stalled-conflict")
    if failing:
        names = sorted(set(failing))
        shown = ", ".join(names[:3]) + (f", +{len(names) - 3} more" if len(names) > 3 else "")
        reasons.append(f"stalled-failing ({shown})")
    if (
        not reasons
        and not pr.get("autoMergeRequest")
        and age_days >= 3
        and rollup
        and not failing
    ):
        reasons.append("stalled-automerge (green, not merged)")
    return age_days, reasons


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", required=True)
    parser.add_argument("--assignee", default="")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    now = datetime.now(timezone.utc)

    prs = gh_json(
        "pr", "list", "-R", args.repo, "--state", "open", "--limit", "100",
        "--json",
        "number,title,createdAt,author,labels,mergeable,statusCheckRollup,autoMergeRequest,url",
    )
    attention = []
    for pr in prs:
        if pr["author"]["login"] != "app/dependabot":
            continue
        age_days, reasons = classify(pr, now)
        print(f"#{pr['number']} age={age_days}d reasons={reasons or '-'} {pr['title']}")
        if reasons:
            attention.append((pr, age_days, reasons))

    if args.dry_run:
        print(f"dry-run: {len(attention)} PR(s) need a human")
        return

    fingerprint = hashlib.sha256(
        json.dumps(
            sorted((pr["number"], tuple(reasons)) for pr, _, reasons in attention)
        ).encode()
    ).hexdigest()[:16]

    existing = gh_json(
        "issue", "list", "-R", args.repo, "--state", "open",
        "--label", LABEL, "--json", "number,body,url",
    )
    issue = existing[0] if existing else None

    if not attention:
        if issue:
            gh("issue", "close", str(issue["number"]), "-R", args.repo,
               "--comment", "All Dependabot PRs are merged or back under automation. Closing until the watchdog finds new work.")
            print(f"closed tracking issue #{issue['number']}")
        else:
            print("nothing needs a human; no tracking issue")
        return

    lines = [
        "These Dependabot PRs cannot finish under automation and need a human:",
        "",
    ]
    for pr, age_days, reasons in sorted(attention, key=lambda x: x[0]["number"]):
        lines.append(
            f"- [ ] [#{pr['number']}]({pr['url']}) {pr['title']} "
            f"— {'; '.join(reasons)} (open {age_days}d)"
        )
    lines += [
        "",
        "Maintained by the Dependabot watchdog workflow; it comments only "
        "when this set changes and closes itself when the list empties.",
        f"{MARKER} {fingerprint} -->",
    ]
    body = "\n".join(lines)

    if issue is None:
        gh("label", "create", LABEL, "-R", args.repo,
           "--description", "Tracking issue maintained by the Dependabot watchdog",
           "--color", "FBCA04", "--force")
        create = ["issue", "create", "-R", args.repo, "--title", TITLE,
                  "--label", LABEL, "--body-file", "-"]
        if args.assignee:
            try:
                url = gh(*create, "--assignee", args.assignee,
                         input_text=body).strip()
                print(f"created tracking issue {url}")
                return
            except RuntimeError as exc:
                # An unassignable assignee (e.g. an organization login:
                # GitHub only assigns users and bots) must never kill the
                # alert itself. Fall through and create it unassigned.
                print(f"warning: could not assign to {args.assignee!r} "
                      f"({exc}); creating unassigned", file=sys.stderr)
        url = gh(*create, input_text=body).strip()
        print(f"created tracking issue {url} (unassigned)")
        return

    old_fingerprint = ""
    for line in (issue.get("body") or "").splitlines():
        if MARKER in line:
            old_fingerprint = line.split(MARKER)[1].strip().removesuffix("-->").strip()
    gh("issue", "edit", str(issue["number"]), "-R", args.repo,
       "--body-file", "-", input_text=body)
    if old_fingerprint != fingerprint:
        gh("issue", "comment", str(issue["number"]), "-R", args.repo,
           "--body", "The set of Dependabot PRs needing human review changed; see the updated list above.")
        print(f"updated tracking issue #{issue['number']} and commented (set changed)")
    else:
        print(f"updated tracking issue #{issue['number']} (set unchanged, no comment)")


if __name__ == "__main__":
    sys.exit(main())
