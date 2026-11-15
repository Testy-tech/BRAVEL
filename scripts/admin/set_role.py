"""Set a user's role (e.g. make your own account platform_admin).

  python scripts/admin/set_role.py <email> <role>

Roles: client, lawyer, firm_admin, platform_admin. Uses the service role key, which the
prevent_role_change trigger allows; the app itself can never change roles.
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # scripts/, for `common`

import argparse  # noqa: E402

from common.env import service_client  # noqa: E402

ROLES = ("client", "lawyer", "firm_admin", "platform_admin")
PER_PAGE = 1000


def find_user_id(client, email: str) -> str | None:
    wanted = email.strip().lower()
    page = 1
    while True:
        users = client.auth.admin.list_users(page=page, per_page=PER_PAGE)
        for user in users:
            if (user.email or "").lower() == wanted:
                return user.id
        if len(users) < PER_PAGE:
            return None
        page += 1


def main() -> int:
    parser = argparse.ArgumentParser(description="Set a user's role.")
    parser.add_argument("email")
    parser.add_argument("role", choices=ROLES)
    args = parser.parse_args()

    client = service_client()
    user_id = find_user_id(client, args.email)
    if not user_id:
        print(f"No user with email {args.email}. Sign up in the app first.")
        return 1

    rows = client.table("profiles").select("role").eq("id", user_id).execute().data
    if not rows:
        print(f"User {args.email} has no profile row.")
        return 1
    before = rows[0]["role"]
    if before == args.role:
        print(f"{args.email} is already {args.role}.")
        return 0

    client.table("profiles").update({"role": args.role}).eq("id", user_id).execute()
    after = client.table("profiles").select("role").eq("id", user_id).execute().data[0]["role"]
    if after != args.role:
        print(f"Role change did not apply (still {after}).")
        return 1
    print(f"{args.email}: {before} -> {after}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
