"""Build the portable game and source archive. --check only audits the inputs."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "逐日-奇点风暴版游戏与源码.zip"
PREFIX = "逐日-天外/"
MODELS = ("星鸾", "烛龙", "玉衡", "惊蛰", "玄武", "金乌", "流萤", "归墟", "太一", "无极")
DOCS = (
    "README.md", "LICENSE", "docs/helio-run.jpg", "docs/THREE-LICENSE.txt",
    "说明.md", "美术与参考.md", "音效采样与混音.md",
    "新战机与关卡.jpg", "凤凰与月谷-修复对照.jpg", "星鸾-机翼修整对照.jpg",
)

# Keep only the reproducible build and test tools. Generated snapshots, source
# downloads, publishing utilities, credentials and video projects stay outside.
QA = """
bake-wuji.cjs night-textures.cjs night-check.cjs eclipse-check.cjs eclipse-poses.js night-panel.js night-cards.js well-gallery.js special-preview.cjs singularity.py singularity.wav fold.wav
pack-game.py portraits.js atelier.js atelier.cjs impact-check.cjs portrait-fit.cjs hull-impact.py menu-preview.cjs stream-check.cjs stream-map.cjs texture-check.cjs
check.cjs balance.cjs venture.cjs stars.cjs biomes.cjs
bake-taiyi.cjs taiyi-look.js omega-showcase.js lunar-limb.cjs observatory.js
sim-lib.cjs drive.cjs rahu-motion.cjs preview-desktop.cjs karst-fit.cjs
sentinels.cjs ascend.cjs ascend-pilot.js solstice.js zenith-controls.js flightdeck.cjs
dragon-fight.cjs dragon-public.cjs dragon-look.js dragon-retry.js dragon-flex.cjs
drake-action.js drake-motion.cjs drake-probe.cjs drake-build.cjs drake-chart.cjs
phoenix-origin.cjs phoenix-bind.cjs flight-stress.cjs airspace.cjs fire-map.cjs
pyre-beat.js pyre-kinematics.cjs moon-space.cjs moon-look.js ember-look.js
phoenix-orbit.js moult-look.js whale-tow.js
pilot.js look.cjs run.js patrol.js guard-look.js orbit-live.js orbit-inspect.js
orbit-seven.js new-wings.js swap.js chrysalis-fit.cjs chrysalis-arms.cjs chrysalis-look.cjs
stage-links.cjs public-sequence.cjs reconnect.cjs standby.cjs ios-sim.cjs compact-ui.cjs
quality.cjs dual.cjs sources.cjs online.cjs serve-check.cjs verify-site.cjs
pc-link.cjs phone-link.cjs coast.cjs touchkit.cjs field-sound.cjs field-index.json
fieldmix.py soundcheck.cjs get-art.py celestial-art.py convert-flight.cjs skin.cjs
shade.py bind.cjs bake.cjs bake.py bake-chrysalis.cjs export-astra.cjs feathers.cjs
export-new.cjs glb.cjs mesh-tools/package.json mesh-tools/package-lock.json
""".split()


def manifest():
    names = [*DOCS, "逐日.html", "build.cjs", "package.json", "package-lock.json"]
    names += [f"逐日号-{model}.glb" for model in MODELS]
    for folder, suffixes in (
        ("src", {".js", ".html", ".css"}),
        ("assets", {".jpg", ".png", ".bin", ".mp3", ".txt"}),
    ):
        for item in sorted((ROOT / folder).iterdir()):
            if not item.is_file() or item.suffix not in suffixes:
                continue
            if item.name in {"keel.png", "emerald.png", "scale-license.txt"}:
                continue  # Superseded scale study, not used by the playable dragon.
            names.append(item.relative_to(ROOT).as_posix())
    names += ["qa/" + name for name in QA]
    if len(names) != len(set(names)):
        raise ValueError("Duplicate entry in package manifest")
    for name in names:
        path = ROOT / name
        if not path.is_file() or path.is_symlink() or ROOT not in path.resolve().parents:
            raise FileNotFoundError(name)
        if "secret" in name.lower() or "send-web" in name or path.suffix in {".key", ".env", ".log", ".mp4"}:
            raise ValueError("Not a game resource: " + name)

    # Don’t silently ship a partial source tree when an entry point changes.
    must_have = {"assets/singularity.mp3", "assets/veilfield.jpg", "assets/starlace.jpg", "assets/moss.jpg", "assets/moss-normal.jpg", "assets/long-flex.bin", "assets/ligature.bin"}
    for sky in ("sylvan", "meridian", "umbra"):
        must_have.update((f"assets/{sky}.png", f"assets/{sky}-prompt.txt"))
    package = json.loads((ROOT / "package.json").read_text(encoding="utf8"))
    for script in package["scripts"].values():
        must_have.update(re.findall(r"\bnode\s+([\w./-]+\.(?:js|cjs|mjs))", script))
    for file in (ROOT / "src").glob("*.js"):
        source = file.read_text(encoding="utf8")
        for ref in re.findall(r"""(?:from\s*|import\s*)['"](\.{1,2}/[^'"]+)['"]""", source):
            must_have.add((file.parent / ref).resolve().relative_to(ROOT).as_posix())
    missing = must_have.difference(names)
    if missing:
        raise FileNotFoundError("Unpackaged dependencies: " + ", ".join(sorted(missing)))
    return names


def digest(stream):
    h = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
        h.update(chunk)
    return h.digest()


def pack(names):
    with (ROOT / "逐日.html").open("rb") as stream:
        header = stream.read(1024 * 1024)
    if b'data-ship="10"' not in header or b'data-realm="14"' not in header or b'id="nightBrief"' not in header:
        raise ValueError("请先运行 npm.cmd run build，生成含十五境、特殊关与十一架战机的逐日.html。")
    with ZipFile(OUTPUT, "w", compression=ZIP_DEFLATED, compresslevel=5) as archive:
        for name in names:
            method = ZIP_STORED if Path(name).suffix in {".jpg", ".png", ".mp3", ".bin"} else ZIP_DEFLATED
            archive.write(ROOT / name, arcname=PREFIX + name, compress_type=method)
    with ZipFile(OUTPUT) as archive:
        if archive.namelist() != [PREFIX + name for name in names]:
            raise ValueError("Archive manifest mismatch")
        for name in names:
            # Reading the entire member checks its CRC as well.
            with archive.open(PREFIX + name) as member, (ROOT / name).open("rb") as source:
                if digest(member) != digest(source):
                    raise ValueError("Archive data mismatch: " + name)
    with OUTPUT.open("rb") as stream:
        print("Verified", OUTPUT.name, len(names), "files", OUTPUT.stat().st_size, "bytes", digest(stream).hex())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="validate package inputs without writing a zip")
    args = parser.parse_args()
    files = manifest()
    if args.check:
        print("Checked", len(files), "files,", len(MODELS), "GLB models. No archive written.")
    else:
        pack(files)
