"""Read public YouTube channel metadata and recent uploads, without credentials."""
import json
import re
import sys
import ssl
from pathlib import Path
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import quote, urlsplit
from urllib.request import HTTPRedirectHandler, HTTPSHandler, Request, build_opener
import xml.etree.ElementTree as ET

ID = re.compile(r"UC[A-Za-z0-9_-]{22}")
HANDLE = re.compile(r"@[\w.\-]{2,50}")
ATOM = "{http://www.w3.org/2005/Atom}"
YT = "{http://www.youtube.com/xml/schemas/2015}"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def read(url):
    request = Request(url, headers={"User-Agent": "Mozilla/5.0 (LinguaFlow channel reader)"})
    context = ssl.create_default_context()
    if not context.get_ca_certs() and Path("/etc/ssl/cert.pem").is_file():
        context.load_verify_locations("/etc/ssl/cert.pem")
    with build_opener(NoRedirect(), HTTPSHandler(context=context)).open(request, timeout=8) as response:
        data = response.read(4_000_001)
    if len(data) > 4_000_000:
        raise ValueError("Phản hồi của kênh quá lớn.")
    return data


class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.channel_id = ""
        self.avatar = ""

    def handle_starttag(self, tag, attributes):
        attr = dict(attributes)
        if tag == "meta" and attr.get("itemprop") == "channelId":
            self.channel_id = attr.get("content", "")
        if tag == "link" and attr.get("type") == "application/rss+xml":
            match = re.search(r"channel_id=(UC[A-Za-z0-9_-]{22})", attr.get("href", ""))
            if match:
                self.channel_id = match[1]
        if tag == "meta" and attr.get("property") == "og:image":
            image = attr.get("content", "")
            if image.startswith(("https://yt3.googleusercontent.com/", "https://yt3.ggpht.com/")):
                self.avatar = image


def discover(value, fetch=read):
    value = value.strip()
    if value.startswith("https://"):
        url = urlsplit(value)
        if url.netloc not in ("www.youtube.com", "youtube.com", "m.youtube.com"):
            raise ValueError("Liên kết kênh YouTube không hợp lệ.")
        value = url.path.rstrip("/").removeprefix("/").removeprefix("channel/")
    if not (ID.fullmatch(value) or HANDLE.fullmatch(value)):
        raise ValueError("Hãy nhập ID kênh, @handle hoặc liên kết kênh YouTube.")
    meta = Metadata()
    page = "https://www.youtube.com/" + (quote(value, safe="@") if value.startswith("@") else "channel/" + value)
    try:
        meta.feed(fetch(page).decode("utf-8"))
    except OSError:
        if value.startswith("@"):
            raise
    channel_id = value if ID.fullmatch(value) else meta.channel_id
    if not ID.fullmatch(channel_id):
        raise RuntimeError("YouTube chưa cung cấp mã kênh cho handle này. Hãy thử ID kênh.")
    feed = ET.fromstring(fetch("https://www.youtube.com/feeds/videos.xml?channel_id=" + channel_id))
    name = feed.findtext(ATOM + "title")
    if feed.findtext(YT + "channelId") not in (channel_id, channel_id[2:]) or not name:
        raise RuntimeError("Nguồn YouTube trả về sai thông tin kênh.")
    videos = {}
    for entry in feed.findall(ATOM + "entry"):
        video_id = entry.findtext(YT + "videoId", "")
        title = entry.findtext(ATOM + "title", "").strip()
        if re.fullmatch(r"[\w-]{11}", video_id, re.ASCII) and title:
            videos[video_id] = {"id": video_id, "title": title}
    return {"id": channel_id, "name": name, "avatar": meta.avatar, "videos": list(videos.values())}


if __name__ == "__main__":
    try:
        print(json.dumps(discover(sys.argv[1])))
    except ValueError as error:
        print(json.dumps({"status": 400, "error": str(error)}))
    except HTTPError as error:
        print(json.dumps({"status": 502, "error": f"YouTube trả HTTP {error.code}. Hãy thử lại sau."}))
    except (OSError, RuntimeError, ET.ParseError) as error:
        print(json.dumps({"status": 502, "error": str(error) if isinstance(error, RuntimeError) else "Chưa đọc được nguồn công khai của YouTube."}))
