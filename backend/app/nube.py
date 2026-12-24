"""Private drive API. The Cloudflare Worker owns the R2 binding and cookie."""

import base64
import hashlib
import hmac
import re
import threading
import time
import unicodedata
import uuid
from datetime import datetime, timezone
from typing import Literal

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from pymongo import ReturnDocument

MAX_BYTES = 90 * 1024 * 1024
CAPACITY = 5_000_000_000
MAX_ITEMS = 5000
SESSION = 8 * 3600
hasher = PasswordHasher()
password_lock = threading.BoundedSemaphore(2)


def blank():
    return {"rev": 0, "items": {}, "garbage": [], "password": None, "generation": 0}


class Atlas:
    """Compare-and-swap keeps directory operations atomic on a shared cluster."""

    def __init__(self, db):
        self.collection = db["nube_v2"]

    def read(self):
        existing = self.collection.find_one({"_id": "personal"})
        if existing is not None:
            return existing
        return self.collection.find_one_and_update(
            {"_id": "personal"},
            {"$setOnInsert": blank()},
            upsert=True,
            return_document=ReturnDocument.AFTER,
        )

    def commit(self, state):
        prev = state["rev"]
        state["rev"] += 1
        result = self.collection.replace_one({"_id": "personal", "rev": prev}, state)
        if not result.matched_count:
            raise HTTPException(409, "conflict")


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Login(Input):
    password: str = Field(min_length=1, max_length=256)


class Change(Login):
    new: str = Field(min_length=12, max_length=256)


class Entry(Input):
    name: str = Field(min_length=1, max_length=200)
    parent: str = Field(default="", max_length=32)


class Payload(Input):
    key: str = Field(pattern=r"^[0-9a-f]{32}$")
    size: int = Field(ge=0, le=MAX_BYTES)
    mime: str = Field(pattern=r"^[a-zA-Z0-9+.\-_/]{1,125}$")
    sha256: str = Field(pattern=r"^[a-f0-9]{64}$")


class NewFile(Entry, Payload):
    pass


class Edit(Payload):
    version: int = Field(ge=1)


class Action(Input):
    op: Literal["rename", "move", "star", "trash", "restore"]
    value: str = Field(default="", max_length=200)


class Collected(Input):
    keys: list[str] = Field(max_length=500)


def stamp():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")


def check(condition, code=400, message="invalid"):
    if not condition:
        raise HTTPException(code, message)


def item_for(state, ident):
    item = state["items"].get(ident)
    check(item, 404, "missing")
    return item


def validate_path(state, parent, ident=""):
    seen = {ident}
    while parent:
        check(parent not in seen, 400, "cycle")
        seen.add(parent)
        directory = item_for(state, parent)
        check(directory["folder"] and not directory["trashed"], 400, "badFolder")
        parent = directory["parent"]


def valid_name(state, name, parent, ident=""):
    name = unicodedata.normalize("NFC", name.strip())
    check(
        name
        and name not in {".", ".."}
        and not re.search(r"[\\/\x00-\x1f\x7f]", name)
        and len(name.encode()) <= 255,
        400,
        "badName",
    )
    for item in state["items"].values():
        if (
            item["id"] != ident
            and not item["trashed"]
            and item["parent"] == parent
            and item["name"].casefold() == name.casefold()
        ):
            raise HTTPException(409, "duplicate")
    return name


def visible(item):
    return {k: v for k, v in item.items() if k != "key"}


def verify_password(state, key, password):
    if state["password"] is None:
        expected = base64.urlsafe_b64encode(
            hmac.digest(key, b"nubelocal/onboarding/v1", "sha256")
        )[:28]
        return hmac.compare_digest(expected, password.encode())
    try:
        return hasher.verify(state["password"], password)
    except VerificationError:
        return False


def make_router(store, pin):
    def gateway(request: Request):
        key = request.headers.get("x-nube-key", "").encode()
        check(
            len(key) == 64
            and hmac.compare_digest(hashlib.sha256(key).hexdigest(), pin),
            403,
            "gateway",
        )
        return key

    router = APIRouter(
        prefix="/api/nube", dependencies=[Depends(gateway)], include_in_schema=False
    )

    def authorize(request: Request, key=Depends(gateway)):
        try:
            token = request.headers.get("authorization", "").removeprefix("Bearer ")
            claims = jwt.decode(
                token,
                key,
                algorithms=["HS256"],
                audience="nubelocal",
                options={"require": ["sub", "exp", "iat", "generation"]},
            )
        except jwt.InvalidTokenError:
            raise HTTPException(401, "session") from None
        state = store.read()
        check(
            claims["sub"] == "owner" and claims["generation"] == state["generation"],
            401,
            "session",
        )
        return state

    def issue(state, key):
        now = int(time.time())
        token = jwt.encode(
            {
                "sub": "owner",
                "aud": "nubelocal",
                "iat": now,
                "exp": now + SESSION,
                "generation": state["generation"],
                "jti": uuid.uuid4().hex,
            },
            key,
            algorithm="HS256",
        )
        return {"token": token, "ttl": SESSION, "initial": state["password"] is None}

    @router.post("/login")
    def login(data: Login, key=Depends(gateway)):
        state = store.read()
        with password_lock:
            check(verify_password(state, key, data.password), 401, "wrong")
        return issue(state, key)

    @router.get("/session")
    def session(state=Depends(authorize)):
        return {"initial": state["password"] is None}

    @router.post("/password")
    def password(data: Change, state=Depends(authorize), key=Depends(gateway)):
        with password_lock:
            check(verify_password(state, key, data.password), 403, "wrong")
            check(data.new != data.password, 400, "different")
            state["password"] = hasher.hash(data.new)
        state["generation"] += 1
        store.commit(state)
        return issue(state, key)

    @router.get("/files")
    def files(state=Depends(authorize)):
        return {
            "items": [visible(i) for i in state["items"].values()],
            "capacity": CAPACITY,
            "initial": state["password"] is None,
        }

    def store_item(state, item):
        check(len(state["items"]) <= MAX_ITEMS, 413, "tooMany")
        check(sum(i["size"] for i in state["items"].values()) <= CAPACITY, 413, "quota")
        store.commit(state)
        return visible(item)

    def create(state, data, folder):
        validate_path(state, data.parent)
        name = valid_name(state, data.name, data.parent)
        now = stamp()
        ident = uuid.uuid4().hex
        entry = {
            **data.model_dump(),
            "id": ident,
            "name": name,
            "created": now,
            "modified": now,
            "folder": folder,
            "version": 1,
            "star": False,
            "trashed": False,
        }
        if folder:
            entry["size"] = 0
        state["items"][ident] = entry
        return store_item(state, entry)

    @router.post("/folders")
    def folder(data: Entry, state=Depends(authorize)):
        return create(state, data, True)

    @router.post("/files")
    def upload(data: NewFile, state=Depends(authorize)):
        return create(state, data, False)

    @router.get("/files/{ident}/content")
    def content(ident: str, state=Depends(authorize)):
        item = item_for(state, ident)
        check(not item["folder"])
        return {"key": item["key"], "name": item["name"], "size": item["size"]}

    @router.put("/files/{ident}")
    def edit(ident: str, data: Edit, state=Depends(authorize)):
        item = item_for(state, ident)
        validate_path(state, item["parent"])
        check(not item["folder"] and not item["trashed"])
        check(data.version == item["version"], 409, "conflict")
        state["garbage"].append(item["key"])
        item.update(data.model_dump(), modified=stamp())
        item["version"] += 1
        return store_item(state, item)

    @router.patch("/files/{ident}")
    def change(ident: str, data: Action, state=Depends(authorize)):
        item = item_for(state, ident)
        if data.op == "restore":
            check(item["trashed"])
            try:
                validate_path(state, item["parent"])
            except HTTPException:
                item["parent"] = ""
            valid_name(state, item["name"], item["parent"], ident)
            item["trashed"] = False
        else:
            validate_path(state, item["parent"])
            check(not item["trashed"])
            if data.op == "rename":
                item["name"] = valid_name(state, data.value, item["parent"], ident)
            elif data.op == "move":
                validate_path(state, data.value, ident)
                valid_name(state, item["name"], data.value, ident)
                item["parent"] = data.value
            elif data.op == "star":
                item["star"] = not item["star"]
            elif data.op == "trash":
                item["trashed"] = True
        if data.op != "star":
            item["modified"] = stamp()
        return store_item(state, item)

    @router.delete("/files/{ident}")
    def purge(ident: str, state=Depends(authorize)):
        check(item_for(state, ident)["trashed"], 409, "trashFirst")
        children = {}
        for item in state["items"].values():
            children.setdefault(item["parent"], []).append(item["id"])
        todo = [ident]
        while todo:
            current = todo.pop()
            item = state["items"].pop(current)
            todo.extend(children.get(current, []))
            if not item["folder"]:
                state["garbage"].append(item["key"])
        store.commit(state)
        return {"ok": True}

    @router.get("/cleanup")
    def cleanup(state=Depends(authorize)):
        return state["garbage"][:500]

    @router.post("/cleanup")
    def collected(data: Collected, state=Depends(authorize)):
        removed = set(data.keys)
        state["garbage"] = [k for k in state["garbage"] if k not in removed]
        store.commit(state)
        return {"more": bool(state["garbage"])}

    return router
