import os
import shutil
import stat
import sys
import tempfile
from pathlib import Path

from PIL import Image, PngImagePlugin


ROOT = Path(__file__).resolve().parent
BACKUP_DIR_NAME = ".image-backups"
EXCLUDED_DIRS = {"node_modules", "venv", ".venv", "__pycache__"}


def is_hidden(path):
    if path.name.startswith("."):
        return True

    if os.name == "nt":
        attributes = getattr(path.lstat(), "st_file_attributes", 0)
        return bool(attributes & getattr(stat, "FILE_ATTRIBUTE_HIDDEN", 0x2))

    return False


def find_pngs():
    images = []
    scan_errors = []

    def report_walk_error(error):
        scan_errors.append(error)
        print(f"Erro ao acessar {error.filename}: {error}", file=sys.stderr)

    for current_dir, directories, filenames in os.walk(
        ROOT, onerror=report_walk_error
    ):
        current_path = Path(current_dir)
        directories[:] = [
            name
            for name in directories
            if name.lower() not in EXCLUDED_DIRS
            and not is_hidden(current_path / name)
            and not (current_path / name).is_symlink()
        ]

        for filename in filenames:
            path = current_path / filename
            if (
                path.suffix.lower() == ".png"
                and not is_hidden(path)
                and not path.is_symlink()
            ):
                images.append(path)

    return images, scan_errors


def make_pnginfo(image):
    pnginfo = PngImagePlugin.PngInfo()
    for key, value in getattr(image, "text", {}).items():
        pnginfo.add_text(key, value)
    return pnginfo


def optimize_image(path):
    temporary_path = None
    original_size = 0

    try:
        original_size = path.stat().st_size
        descriptor, temporary_name = tempfile.mkstemp(
            prefix=".otimizando-", suffix=".png", dir=str(path.parent)
        )
        os.close(descriptor)
        temporary_path = Path(temporary_name)

        with Image.open(path) as image:
            if image.format != "PNG":
                return "skipped", original_size, original_size

            if getattr(image, "n_frames", 1) > 1:
                print(f"Ignorada (PNG animado): {path.relative_to(ROOT)}")
                return "skipped", original_size, original_size

            image.load()
            options = {
                "format": "PNG",
                "optimize": True,
                "compress_level": 9,
                "pnginfo": make_pnginfo(image),
            }
            for key in (
                "icc_profile",
                "dpi",
                "transparency",
                "exif",
                "gamma",
                "srgb",
                "chromaticity",
            ):
                if key in image.info:
                    options[key] = image.info[key]

            image.save(temporary_path, **options)

        optimized_size = temporary_path.stat().st_size
        if optimized_size >= original_size:
            return "unchanged", original_size, original_size

        backup_path = ROOT / BACKUP_DIR_NAME / path.relative_to(ROOT)
        backup_path.parent.mkdir(parents=True, exist_ok=True)
        if not backup_path.exists():
            shutil.copy2(path, backup_path)

        os.replace(temporary_path, path)
        temporary_path = None
        print(
            f"Otimizada: {path.relative_to(ROOT)} "
            f"({original_size:,} -> {optimized_size:,} bytes)"
        )
        return "optimized", original_size, optimized_size
    except (OSError, ValueError) as error:
        print(f"Erro ao processar {path.relative_to(ROOT)}: {error}", file=sys.stderr)
        return "error", original_size, original_size
    finally:
        if temporary_path is not None:
            try:
                temporary_path.unlink()
            except FileNotFoundError:
                pass


def main():
    images, scan_errors = find_pngs()
    totals = {
        "optimized": 0,
        "unchanged": 0,
        "skipped": 0,
        "error": len(scan_errors),
    }
    original_total = 0
    final_total = 0

    for image_path in images:
        result, original_size, final_size = optimize_image(image_path)
        totals[result] += 1
        original_total += original_size
        final_total += final_size

    saved = original_total - final_total
    print(
        f"\nPNG encontrados: {len(images)} | "
        f"otimizados: {totals['optimized']} | "
        f"sem redução: {totals['unchanged']} | "
        f"ignorados: {totals['skipped']} | "
        f"erros: {totals['error']}"
    )
    print(
        f"Redução total: {saved:,} bytes "
        f"({original_total:,} -> {final_total:,} bytes)"
    )
    if totals["optimized"]:
        print(f"Backups originais: {ROOT / BACKUP_DIR_NAME}")

    return 1 if totals["error"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
