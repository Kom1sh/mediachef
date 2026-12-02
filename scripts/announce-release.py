#!/usr/bin/env python3
"""Announce a published stable MediaChef release once."""

import json
import os
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


CHANNEL = "mediachefapp"
INSTALLERS = (".dmg", ".exe", ".AppImage", ".deb", ".zip")


class DeliveryError(Exception):
    """The Telegram request failed, possibly after the post was accepted."""

    def __init__(self, message, rejected=False):
        super().__init__(message)
        self.rejected = rejected


def request_json(url, payload=None, headers=None):
    request = Request(url, headers=headers or {})
    if payload is not None:
        request.add_header("Content-Type", "application/json")
        request.data = json.dumps(payload).encode()
    with urlopen(request, timeout=20) as response:
        return json.load(response)


def github(path, payload=None):
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {os.environ['GH_TOKEN']}",
    }
    try:
        return request_json(f"{os.environ['GITHUB_API_URL']}{path}", payload, headers)
    except HTTPError as error:
        raise RuntimeError(f"GitHub API returned HTTP {error.code}.") from None
    except (OSError, ValueError):
        raise RuntimeError("Could not read the GitHub API response.") from None


def send_message(token, text):
    try:
        result = request_json(
            f"https://api.telegram.org/bot{token}/sendMessage",
            {
                "chat_id": f"@{CHANNEL}",
                "text": text,
                "link_preview_options": {"is_disabled": True},
            },
        )
    except HTTPError as error:
        if 400 <= error.code < 500:
            try:
                response = json.load(error)
            except (OSError, ValueError):
                response = {}
            if response.get("ok") is False:
                raise DeliveryError(f"Telegram rejected the request (HTTP {error.code}).", rejected=True) from None
        raise DeliveryError(f"Telegram delivery is uncertain (HTTP {error.code}).") from None
    except (URLError, OSError, ValueError):
        raise DeliveryError("Telegram delivery is uncertain. Check the channel before retrying.") from None

    message_id = result.get("result", {}).get("message_id")
    if result.get("ok") is not True or not isinstance(message_id, int):
        raise DeliveryError("Telegram returned an unexpected response. Check the channel before retrying.")
    return f"https://t.me/{CHANNEL}/{message_id}"


def latest_status(commit_path, context):
    for page in range(1, 21):
        statuses = github(f"{commit_path}/statuses?per_page=100&page={page}")
        for status in statuses:
            if status["context"] == context:
                return status["state"]
        if len(statuses) < 100:
            return None
    raise RuntimeError("Could not verify whether the release has already been announced.")


def announce():
    tag = os.environ.get("GITHUB_REF_NAME", "")
    if os.environ.get("GITHUB_REF_TYPE") != "tag" or not re.fullmatch(r"v\d+\.\d+\.\d+", tag):
        print("Only stable release tags are announced.")
        return

    token = os.environ.get("MEDIACHEF_TELEGRAM_BOT_TOKEN")
    if not token:
        print("::warning::Set the MEDIACHEF_TELEGRAM_BOT_TOKEN Actions secret to enable announcements.")
        return

    repo = f"/repos/{os.environ['GITHUB_REPOSITORY']}"
    release = github(f"{repo}/releases/tags/{tag}")
    if release["draft"] or release["prerelease"] or not release["published_at"]:
        print("Only published stable releases are announced.")
        return
    assets = {asset["name"] for asset in release["assets"] if asset["state"] == "uploaded"}
    if "latest.json" not in assets or not all(any(name.endswith(ext) for name in assets) for ext in INSTALLERS):
        raise RuntimeError("Release manifest or installers are missing. Telegram post was skipped.")

    sha = os.environ["GITHUB_SHA"]
    context = f"mediachef/telegram/{tag}"
    status = latest_status(f"{repo}/commits/{sha}", context)
    if status == "success":
        print(f"{tag} was already announced.")
        return
    if status == "pending":
        raise RuntimeError(f"Delivery of {tag} is uncertain. Check the channel before resetting {context}.")

    statuses = f"{repo}/statuses/{sha}"
    github(statuses, {"context": context, "state": "pending", "description": "Sending the Telegram post"})
    text = (
        f"MediaChef {tag} is out.\n\n"
        f"Download for macOS, Windows or Linux and see what changed:\n{release['html_url']}"
    )
    try:
        message_url = send_message(token, text)
    except DeliveryError as error:
        if error.rejected:
            github(statuses, {"context": context, "state": "failure", "description": "Telegram rejected the post"})
        raise

    github(statuses, {
        "context": context,
        "state": "success",
        "description": "Announced in Telegram",
        "target_url": message_url,
    })
    print(f"Posted {tag} to {message_url}")


if __name__ == "__main__":
    try:
        announce()
    except (DeliveryError, RuntimeError) as error:
        sys.exit(str(error))
