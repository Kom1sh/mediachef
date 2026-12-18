#!/usr/bin/env python3
"""Announce a published stable MediaChef release once."""

import json
import os
import re
import sys
from urllib.error import HTTPError
from urllib.request import Request, urlopen


CHANNEL = "mediachefapp"
BOT = "mediachefappbot"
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


def telegram(token, method, payload):
    try:
        result = request_json(
            f"https://api.telegram.org/bot{token}/{method}", payload,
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
    except (OSError, ValueError):
        raise DeliveryError(f"Telegram {method} did not return a readable response.") from None

    if result.get("ok") is not True or not isinstance(result.get("result"), dict):
        raise DeliveryError(f"Telegram {method} returned an unexpected response.")
    return result["result"]


def send_message(token, text):
    result = telegram(token, "sendMessage", {
        "chat_id": f"@{CHANNEL}",
        "text": text,
        "link_preview_options": {"is_disabled": True},
    })
    message_id = result.get("message_id")
    if not isinstance(message_id, int):
        raise DeliveryError("Telegram returned no message ID. Check the channel before retrying.")
    return f"https://t.me/{CHANNEL}/{message_id}"


def check_bot():
    token = os.environ.get("MEDIACHEF_TELEGRAM_BOT_TOKEN")
    if not token:
        raise RuntimeError("The MEDIACHEF_TELEGRAM_BOT_TOKEN Actions secret is missing.")

    bot = telegram(token, "getMe", {})
    if bot.get("username", "").lower() != BOT:
        raise RuntimeError("The Telegram token belongs to a different bot.")
    member = telegram(token, "getChatMember", {"chat_id": f"@{CHANNEL}", "user_id": bot["id"]})
    if member.get("status") != "administrator" or not member.get("can_post_messages"):
        raise RuntimeError(f"The bot lacks permission to post in @{CHANNEL}.")

    allowed = {"can_be_edited", "can_manage_chat", "can_post_messages"}
    extra = sorted(key for key, value in member.items() if key.startswith("can_") and value and key not in allowed)
    if extra:
        raise RuntimeError(f"The bot has unexpected channel permissions: {', '.join(extra)}.")
    print(f"@{bot['username']} can publish to @{CHANNEL}.")


def publish_post(validate_only=False):
    text = os.environ.get("MEDIACHEF_TELEGRAM_TEXT", "").strip()
    if not 1 <= len(text) <= 4096:
        raise RuntimeError("The Telegram post must contain 1 to 4096 characters.")

    if validate_only:
        check_bot()
        print(f"Validated a {len(text)}-character post. Nothing was published.")
        return

    token = os.environ.get("MEDIACHEF_TELEGRAM_BOT_TOKEN")
    if not token:
        raise RuntimeError("The MEDIACHEF_TELEGRAM_BOT_TOKEN Actions secret is missing.")
    print(f"Published in Telegram: {send_message(token, text)}")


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
    if os.environ.get("GITHUB_REF_TYPE") != "tag" or not re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+", tag):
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
    summaries = {
        "v1.0.3": (
            "MediaChef no longer asks for twice the size of your entire video when you export a short clip. "
            "Size-limited compression now uses your target size, and audio exports account for duration. "
            "Disk space messages are available in all 10 languages."
        ),
        "v1.0.0": (
            "Drop in a recording and choose a task in Auto mode. "
            "Transcribe audio or video, select a clip on the timeline, and retry just the files that need it."
        ),
        "v1.0.2": (
            "On Mac, Right Option keeps your text field in focus during dictation. "
            "The shortcut stays active when you close the editor. "
            "After updating, macOS may ask for Accessibility and Microphone access again.\n\n"
            "On all platforms, you can now review new releases in the app and skip individual versions."
        ),
        "v1.0.1": (
            "MediaChef now detects the language after a long silent opening. "
            "SRT and WebVTT subtitles stay within the recording or selected clip. "
            "Open the original file and run the task again to regenerate an earlier result."
        ),
    }
    text = f"MediaChef {tag[1:]} is out.\n\n"
    if tag in summaries:
        text += summaries[tag] + "\n\n"
    text += f"Download for macOS, Windows or Linux:\n{release['html_url']}"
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
        match sys.argv[1:]:
            case []:
                announce()
            case ["--check"]:
                check_bot()
            case ["--publish-post"]:
                publish_post()
            case ["--validate-post"]:
                publish_post(validate_only=True)
            case _:
                raise RuntimeError("Unknown command.")
    except (DeliveryError, RuntimeError) as error:
        sys.exit(str(error))
