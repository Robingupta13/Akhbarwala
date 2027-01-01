"""Freeze explicit material masks for the original v05 bazaar cast.

Run from the repository:
    blender -b --python tools/character-authoring/author_background_masks_v12.py \
      -- game/assets/characters/v12/background

The original contour/sculpt function is evaluated without creating or exporting
meshes. Each *authored surface call* is assigned a semantic finish, not guessed
from paint colour. The two deliberately mixed cloth/skin contours follow the
identical original torso/sleeve predicates. We verify every generated vertex
against the original GLB in exported position + colour space, taking its
actual index order. GLBs, bones, weights, animation and paint remain untouched.
"""
import ast
import base64
import collections
import hashlib
import json
import pathlib
import struct
import sys
from math import sin
from mathutils.kdtree import KDTree

ROOT = pathlib.Path(__file__).resolve().parents[2]
SOURCE = ROOT / "tools/character-authoring/build_cast.py"
ASSETS = ROOT / "game/assets/characters/v05"
OUT = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
SOURCE_SHA256 = "ccbeea130b9206267bb9d8d0d76293a064acdbcc959b8e96bd7c52adfd7ae6a2"
SURFACE = {
    "plaster": 0, "wood": 1, "cloth": 2, "skin": 3, "paper": 4,
    "paint": 5, "metal": 6, "rubber": 7, "glass": 8, "leaf": 9,
    "water": 10, "stone": 11, "ceramic": 12, "hair": 13, "soil": 14,
}
NAMES = {v:k for k,v in SURFACE.items()}

# Every call on the original human sculpt is tagged by semantic authoring part.
# Source hash and AST coverage below prevent silent drift if v05 is revised.
PART_FINISH = {
    159: ("contoured torso and exposed midriff", "mixed_torso"),
    160: ("neck", "skin"),
    175: ("trouser legs / exposed legs", "mixed_leg"),
    179: ("shoe uppers / bare feet", "mixed_foot"),
    180: ("shoe and sandal soles", "rubber"),
    182: ("sandal toe strap", "rubber"),
    183: ("sandal instep strap", "rubber"),
    185: ("shoelaces", "cloth"),
    206: ("sleeves and exposed arms", "mixed_sleeve"),
    209: ("palm", "skin"),
    212: ("fingers", "skin"),
    213: ("thumb", "skin"),
    215: ("gold bangles / red bangle", "mixed_bangles"),
    241: ("pleated lungi/sari and woven motifs", "cloth"),
    251: ("sari pallu and selvedge", "cloth"),
    256: ("hanging pallu", "cloth"),
    259: ("lungi knot", "cloth"),
    260: ("shoulder gamcha", "cloth"),
    262: ("gamcha trim", "cloth"),
    266: ("trouser rise", "cloth"),
    269: ("shirt collar", "cloth"),
    270: ("collar piping", "cloth"),
    271: ("placket buttons", "metal"),
    275: ("pockets", "cloth"),
    276: ("pocket piping", "cloth"),
    277: ("pocket buttons", "metal"),
    279: ("leather belt", "rubber"),
    280: ("belt buckle", "metal"),
    283: ("epaulettes", "cloth"),
    284: ("mail badge", "cloth"),
    286: ("badge threads", "cloth"),
    288: ("back satchel", "cloth"),
    289: ("front leather shoulder strap", "rubber"),
    290: ("rear leather shoulder strap", "rubber"),
    314: ("sculpted face", "skin"),
    318: ("eye sclera", "glass"),
    320: ("eye iris", "glass"),
    321: ("eye pupil", "glass"),
    322: ("eye catchlight", "glass"),
    328: ("upper eyelid / eyeliner", "skin"),
    329: ("lower eyelid", "skin"),
    334: ("eyebrows", "hair"),
    337: ("ear", "skin"),
    338: ("ear bowl", "skin"),
    339: ("ear helix", "skin"),
    341: ("earring hook", "metal"),
    342: ("earring pendant", "metal"),
    343: ("earring bead", "ceramic"),
    346: ("nostril", "skin"),
    352: ("upper lip", "skin"),
    353: ("lower lip", "skin"),
    354: ("smile line", "skin"),
    361: ("moustache", "hair"),
    366: ("spectacle rims", "metal"),
    367: ("spectacle bridge", "metal"),
    382: ("combed hair cap", "hair"),
    389: ("hair bun", "hair"),
    390: ("sindoor / hair-part pigment", "paint"),
    392: ("bindi", "paint"),
    393: ("nose stud", "metal"),
    395: ("necklace", "metal"),
    400: ("turban / head wrap", "cloth"),
    401: ("turban trim", "cloth"),
    407: ("helmet shell", "paint"),
    408: ("helmet trim", "rubber"),
    409: ("helmet peak", "paint"),
    413: ("helmet strap", "rubber"),
    415: ("helmet mark", "paint"),
    416: ("helmet badge", "paint"),
    428: ("sculpted flower petals", "leaf"),
    434: ("tea kettle body", "metal"),
    435: ("kettle grip", "rubber"),
    436: ("kettle spout", "metal"),
    437: ("kettle lid handle", "rubber"),
    439: ("terracotta kulhad", "ceramic"),
    440: ("kulhad lip / tea surface", "ceramic"),
    446: ("woven basket body", "wood"),
    447: ("basket rim", "wood"),
    448: ("basket handle", "wood"),
    460: ("newspaper stack", "paper"),
    461: ("newspaper bundle band", "cloth"),
    462: ("newspaper printed lines", "paper"),
    464: ("cloth shopping bag", "cloth"),
    465: ("bag handle", "cloth"),
}
raw_source = SOURCE.read_bytes()
assert hashlib.sha256(raw_source).hexdigest() == SOURCE_SHA256, "Pinned v05 authoring source has changed; review semantic call-site table."
source_text = raw_source.decode()
tree = ast.parse(source_text)
human = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "human")
call_lines = {
    node.lineno for node in ast.walk(human)
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute)
    and isinstance(node.func.value, ast.Name) and node.func.value.id == "a"
    and node.func.attr in {"vertical","path","tube","oval","panel","vertex"}
}
assert call_lines == set(PART_FINISH), (call_lines - PART_FINISH.keys(), PART_FINISH.keys() - call_lines)

# Evaluate immutable authoring routines, omitting the DCC/export main block.
scope = {"__name__": "background_authoring", "__file__": str(SOURCE)}
exec(compile(source_text.split("\nnames=list(CAST)")[0], str(SOURCE), "exec"), scope)
sculpt = scope["Sculpt"]
original_vertex = sculpt.vertex

def tagged_vertex(self, p, color, weights):
    frame = sys._getframe(1)
    ring = None
    authored = None
    while frame:
        if frame.f_code.co_filename == str(SOURCE):
            if frame.f_code.co_name == "ringmesh":
                ring = frame
            if frame.f_code.co_name in ("human", "flower"):
                authored = frame
                break
        frame = frame.f_back
    if authored is None:
        raise AssertionError("Surface vertex has no original authoring call site")
    line = authored.f_lineno
    part, kind = PART_FINISH[line]
    l = authored.f_locals
    if kind == "mixed_torso":
        ang = ring.f_locals["a"]
        if ((l["sty"] == "lungi" and p.y / l["H"] > 1.30 and sin(ang) > .28 and abs(p.x) < .14)
            or (l["sty"] == "sari" and p.y / l["H"] < .93)):
            kind = "skin"
        else:
            kind = "cloth"
    elif kind == "mixed_leg":
        kind = "skin" if l["sty"] in ("lungi","sari") else "cloth"
    elif kind == "mixed_foot":
        kind = "skin" if l["barefoot"] else "rubber"
    elif kind == "mixed_sleeve":
        kind = "cloth" if l["sty"] != "lungi" and p.y > l["sleeveCut"] else "skin"
    elif kind == "mixed_bangles":
        kind = "paint" if l["k"] == 1 else "metal"
    n = original_vertex(self, p, color, weights)
    if not hasattr(self, "finish_ids"):
        self.finish_ids, self.finish_parts = [], []
    self.finish_ids.append(SURFACE[kind])
    self.finish_parts.append(line)
    return n

sculpt.vertex = tagged_vertex

def glb(path):
    raw = path.read_bytes()
    magic, version, length = struct.unpack_from("<4sII", raw)
    jslen, jsmark = struct.unpack_from("<I4s", raw, 12)
    bnlen, bnmark = struct.unpack_from("<I4s", raw, 20 + jslen)
    assert (magic,version,length,jsmark,bnmark) == (b"glTF",2,len(raw),b"JSON",b"BIN\0")
    return raw, json.loads(raw[20:20+jslen]), raw[28+jslen:28+jslen+bnlen]

def vec3_accessor(data, g, index):
    a = g["accessors"][index]
    b = g["bufferViews"][a["bufferView"]]
    assert a["componentType"] == 5126 and a["type"] == "VEC3"
    offset = a.get("byteOffset",0) + b.get("byteOffset",0)
    stride = b.get("byteStride",12)
    values = [struct.unpack_from("<fff",data,offset+i*stride) for i in range(a["count"])]
    return values, b"".join(struct.pack("<fff",*p) for p in values)

def fnv1a(data):
    x = 2166136261
    for b in data:
        x = ((x ^ b) * 16777619) & 0xffffffff
    return f"{x:08x}"

def rle(masks):
    packed = bytearray()
    r = 0
    while r < len(masks):
        k, end = masks[r], r+1
        while end < len(masks) and masks[end] == k:
            end += 1
        packed.append(k)
        count = end-r
        while count >= 128:
            packed.append((count & 127) | 128)
            count >>= 7
        packed.append(count)
        r = end
    return base64.b64encode(packed).decode()

def create_mask(role):
    raw, g, data = glb(ASSETS / (role + ".glb"))
    assert len(g["meshes"]) == 1 and len(g["meshes"][0]["primitives"]) == 1
    p = g["meshes"][0]["primitives"][0]
    pos, pos_bytes = vec3_accessor(data, g, p["attributes"]["POSITION"])
    col, color_bytes = vec3_accessor(data, g, p["attributes"]["COLOR_0"])
    a, _, _ = scope["human"](role, scope["CAST"][role])
    orig_pos = [(x,z,-y) for x,y,z in a.verts]
    orig_color = [c[:3] for c in a.colors]
    assert len(orig_pos) == len(pos) == len(a.finish_ids) == len(col)
    # Deterministic exported-order lookup. Blender glTF converts axes and may
    # serialize single-precision rounded coordinates or reorder primitive vertices.
    # Match to a tight geometric tolerance and exact authored linear paint.
    lookup = KDTree(len(orig_pos))
    for i,p0 in enumerate(orig_pos):
        lookup.insert(p0,i)
    lookup.balance()
    used=set(); mask=[]; pos_error=0.; color_error=0.
    for xyz,rgb in zip(pos,col):
        candidates = []
        for _, i, dist in lookup.find_range(xyz, .000003):
            if i in used:
                continue
            diff = max(abs(x-y) for x,y in zip(orig_color[i],rgb))
            if diff <= .000003:
                candidates.append((diff, dist, i))
        if not candidates:
            raise AssertionError(f"{role}: vertex {len(mask)} not matched: {xyz} / {rgb}")
        ids = {a.finish_ids[i] for _,_,i in candidates}
        if len(ids) != 1:
            raise AssertionError(f"{role}: ambiguous material match at {xyz}: {ids}")
        diff,dist,i = min(candidates)
        used.add(i); mask.append(a.finish_ids[i])
        pos_error=max(pos_error,dist);color_error=max(color_error,diff)
    assert len(used) == len(orig_pos)
    groups=collections.Counter(mask)
    parts=collections.Counter(a.finish_parts)
    return {
        "vertexCount":len(mask),
        "sourceGLBSha256":hashlib.sha256(raw).hexdigest(),
        "positionColorFNV1a":fnv1a(pos_bytes+color_bytes),
        "match":{"maxPositionErrorMetres":pos_error,"maxLinearPaintError":color_error},
        "regions":{NAMES[k]:v for k,v in sorted(groups.items())},
        "parts":{PART_FINISH[k][0]:v for k,v in sorted(parts.items())},
        "maskRle":rle(mask),
    }

roles = [x for x in scope["CAST"] if x != "courier"]
result = {"version":"0.12.0","encoding":"base64/material-byte + run-length unsigned LEB128",
          "source":"tools/character-authoring/build_cast.py","sourceAuthoringSha256":SOURCE_SHA256,
          "surfaceIds":SURFACE,"assets":{}}
for role in roles:
    m = create_mask(role)
    result["assets"][role] = m
    print("VERIFIED", role, m["vertexCount"], m["regions"], flush=True)
(OUT/"finish-masks.json").write_text(json.dumps(result, indent=2)+"\n")
print("Generated mask sidecar:",OUT/"finish-masks.json",flush=True)
