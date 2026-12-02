import os
import shutil
import sys
import tempfile
from pathlib import Path

from PIL import Image, PngImagePlugin


ROOT = Path(__file__).resolve().parent
ASSETS_ROOT = ROOT / "src" / "assets"
BACKUP_ROOT = ROOT / ".image-backups" / "webp-conversion"
BACKGROUND_PREFIX = "fundo-"
WEBP_QUALITY = 75
PNG_PALETTE_COLORS = 256


def make_pnginfo(image):
    pnginfo = PngImagePlugin.PngInfo()
    for key, value in getattr(image, "text", {}).items():
        pnginfo.add_text(key, value)
    return pnginfo


def save_backup(path):
    backup_path = BACKUP_ROOT / path.relative_to(ROOT)
    backup_path.parent.mkdir(parents=True, exist_ok=True)
    if not backup_path.exists():
        shutil.copy2(path, backup_path)


def optimize_png(path):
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
            quantized = image.convert("RGBA").quantize(
                colors=PNG_PALETTE_COLORS,
                method=Image.Quantize.FASTOCTREE,
                dither=Image.Dither.FLOYDSTEINBERG,
            )
            options = {
                "format": "PNG",
                "optimize": True,
                "compress_level": 9,
                "pnginfo": make_pnginfo(image),
            }
            for key in (
                "icc_profile",
                "dpi",
                "exif",
                "gamma",
                "srgb",
                "chromaticity",
            ):
                if key in image.info:
                    options[key] = image.info[key]
            quantized.save(temporary_path, **options)

        optimized_size = temporary_path.stat().st_size
        if optimized_size >= original_size:
            return "unchanged", original_size, original_size

        save_backup(path)
        os.replace(temporary_path, path)
        temporary_path = None
        print(
            f"PNG otimizado: {path.relative_to(ROOT)} "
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


def convert_background(path):
    temporary_path = None
    original_size = 0
    webp_path = path.with_suffix(".webp")

    try:
        original_size = path.stat().st_size
        if webp_path.exists():
            raise FileExistsError(f"o destino já existe: {webp_path.relative_to(ROOT)}")

        descriptor, temporary_name = tempfile.mkstemp(
            prefix=".convertendo-", suffix=".webp", dir=str(path.parent)
        )
        os.close(descriptor)
        temporary_path = Path(temporary_name)

        with Image.open(path) as image:
            if image.format != "PNG":
                return "skipped", original_size, original_size
            if getattr(image, "n_frames", 1) > 1:
                print(f"Ignorado (PNG animado): {path.relative_to(ROOT)}")
                return "skipped", original_size, original_size

            image.load()
            options = {
                "format": "WEBP",
                "quality": WEBP_QUALITY,
                "method": 6,
                "exact": True,
            }
            for key in ("icc_profile", "exif", "xmp"):
                if key in image.info:
                    options[key] = image.info[key]
            image.save(temporary_path, **options)

        webp_size = temporary_path.stat().st_size
        save_backup(path)
        os.replace(temporary_path, webp_path)
        temporary_path = None
        path.unlink()
        print(
            f"Fundo convertido: {path.relative_to(ROOT)} -> "
            f"{webp_path.relative_to(ROOT)} "
            f"({original_size:,} -> {webp_size:,} bytes)"
        )
        return "converted", original_size, webp_size
    except (OSError, ValueError) as error:
        print(f"Erro ao converter {path.relative_to(ROOT)}: {error}", file=sys.stderr)
        return "error", original_size, original_size
    finally:
        if temporary_path is not None:
            try:
                temporary_path.unlink()
            except FileNotFoundError:
                pass


def find_pngs():
    return sorted(
        path
        for path in ASSETS_ROOT.rglob("*")
        if path.is_file() and path.suffix.lower() == ".png"
    )


def main():
    images = find_pngs()
    totals = {"converted": 0, "optimized": 0, "unchanged": 0, "skipped": 0, "error": 0}
    original_total = 0
    final_total = 0

    for image_path in images:
        if image_path.name.lower().startswith(BACKGROUND_PREFIX):
            result, original_size, final_size = convert_background(image_path)
        else:
            result, original_size, final_size = optimize_png(image_path)

        totals[result] += 1
        original_total += original_size
        final_total += final_size

    print(
        f"\nPNG encontrados: {len(images)} | "
        f"fundos convertidos: {totals['converted']} | "
        f"PNG quantizados: {totals['optimized']} | "
        f"sem redução: {totals['unchanged']} | "
        f"ignorados: {totals['skipped']} | "
        f"erros: {totals['error']}"
    )
    print(
        f"Redução total: {original_total - final_total:,} bytes "
        f"({original_total:,} -> {final_total:,} bytes)"
    )
    if totals["converted"] or totals["optimized"]:
        print(f"Backups originais: {BACKUP_ROOT}")

    return 1 if totals["error"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
