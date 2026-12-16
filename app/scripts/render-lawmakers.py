"""Render silent MP4 loops from local portraits and LivePortrait's human templates."""
import argparse
import json
import os
import pickle
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")

import numpy as np
import torch
from scipy.spatial.transform import Rotation

APP = Path(__file__).resolve().parents[1]
HOME = Path(os.environ.get("ANIMATION_HOME", Path.home() / ".local/share/simulacrum/animation"))
LP = HOME / "LivePortrait"
LIBRARY = APP / "static/lawmakers"
sys.path.insert(0, str(LP))

from inference import ArgumentConfig, CropConfig, InferenceConfig, LivePortraitPipeline, partial_fields


def read_motion(name):
    # Only use the trusted, pinned upstream templates. Never load participant files.
    with (LP / "assets/examples/driving" / (name + ".pkl")).open("rb") as src:
        return pickle.load(src)["motion"]


def loop_template(mode, folder):
    """Ease the 3D pose and expression back to the first frame at the loop boundary."""
    speaking = mode == "speaking"
    # Use the same quiet head pose for both states. Only transfer mouth
    # movement from the speaking example to avoid an unrelated facial reaction.
    speech = read_motion("talking")[22:60]
    frames = read_motion("d8")[:len(speech) * 2:2] if speaking else read_motion("d8")[:96:2]
    blink = read_motion("d2")[::2]
    eyes = [11, 13, 15, 16, 18]
    lips = [6, 12, 14, 17, 19, 20]
    first = frames[0]
    start = Rotation.from_matrix(first["R_d"])
    motion = []
    for index, frame in enumerate(frames):
        weight = min(1, index / 5, (len(frames) - 1 - index) / 6)
        weight = (1 - np.cos(np.pi * weight)) / 2
        relative = Rotation.from_matrix(frame["R_d"]) * start.inv()
        rotation = Rotation.from_rotvec(relative.as_rotvec() * weight * 0.6) * start
        exp = (frame["exp"] - first["exp"]) * 0.39
        if speaking:
            exp[:, lips] = (speech[index]["exp"] - speech[0]["exp"])[:, lips] * 0.78
        else:
            exp[:, lips] = 0
            if 24 <= index < 24 + len(blink):
                exp[:, eyes] += (blink[index - 24]["exp"] - blink[0]["exp"])[:, eyes]
        motion.append({
            "R": rotation.as_matrix().astype("float32"),
            "scale": first["scale"].copy(),
            "t": (first["t"] + (frame["t"] - first["t"]) * weight * 0.4).astype("float32"),
            "exp": (first["exp"] + weight * exp).astype("float32"),
        })
    path = folder / (mode + ".pkl")
    with path.open("wb") as fp:
        pickle.dump(dict(n_frames=len(motion), output_fps=15 if speaking else 12, motion=motion,
                         c_eyes_lst=[], c_lip_lst=[]), fp)
    return str(path)


class DepthSlices(torch.nn.Module):
    """Evaluate a padded Conv3d one kernel plane at a time to avoid large MPS workspaces."""
    def __init__(self, conv):
        super().__init__()
        assert conv.groups == 1 and conv.stride[0] == 1 and conv.dilation == (1, 1, 1)
        assert conv.kernel_size[0] == 2 * conv.padding[0] + 1
        self.conv = conv

    def forward(self, x):
        c = self.conv
        b, channels, depth, h, w = x.shape
        x = x.transpose(1, 2).reshape(b * depth, channels, h, w).contiguous(memory_format=torch.channels_last)
        result = 0
        for i, weight in enumerate(c.weight.unbind(2)):
            y = torch.nn.functional.conv2d(x, weight, c.bias if i == c.padding[0] else None,
                                           stride=c.stride[1:], padding=c.padding[1:])
            y = y.view(b, depth, *y.shape[1:])
            shift = i - c.padding[0]
            if shift:
                y = torch.nn.functional.pad(y, (0, 0, 0, 0, 0, 0, -shift, shift))
            result = result + y
        return result.transpose(1, 2).contiguous()


def slice_convolutions(layer):
    for name, sub in layer.named_children():
        if isinstance(sub, torch.nn.Conv3d):
            setattr(layer, name, DepthSlices(sub))
        else:
            slice_convolutions(sub)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    ids = [person["id"] for person in json.loads((APP / "src/lib/lawmakers.json").read_text())]
    parser.add_argument("ids", nargs="+", choices=ids, metavar="ID", help="Two-digit library IDs")
    parser.add_argument("--out", type=Path, default=LIBRARY)
    parser.add_argument("--portraits", type=Path, help="Override the bundled stills with NN.jpg files")
    parser.add_argument("--replace", action="store_true")
    parser.add_argument("--only", choices=["listening", "speaking"])
    args = parser.parse_args()
    cpu = os.environ.get("LP_CPU") == "1"
    torch.set_num_threads(3)
    cfg = ArgumentConfig(flag_normalize_lip=False, source_max_dim=640,
                         flag_force_cpu=cpu, flag_use_half_precision=False)
    pipeline = LivePortraitPipeline(partial_fields(InferenceConfig, vars(cfg)),
                                    partial_fields(CropConfig, vars(cfg)))
    slice_convolutions(pipeline.live_portrait_wrapper.warping_module)
    slice_convolutions(pipeline.live_portrait_wrapper.appearance_feature_extractor)
    if pipeline.live_portrait_wrapper.device == "mps" and os.environ.get("LP_FP16", "1") == "1":
        wrapper = pipeline.live_portrait_wrapper
        wrapper.warping_module.half()
        wrapper.spade_generator.half()
        # Keep face detection and extraction in full precision.
        decode = wrapper.warp_decode
        def half_decode(feature, source, driving):
            out = decode(feature.half(), source.half(), driving.half())
            out["out"] = out["out"].float()
            return out
        wrapper.warp_decode = half_decode
    print("LivePortrait device:", pipeline.live_portrait_wrapper.device, flush=True)
    def progress(module, inputs, output):
        nonlocal count
        count += 1
        if count == 1 or count % 15 == 0:
            print(f"Frame {count} after {time.monotonic() - started:.2f}s", flush=True)
    pipeline.live_portrait_wrapper.spade_generator.register_forward_hook(progress)
    for ref in dict.fromkeys(args.ids):
        dest = args.out / ref
        modes = [args.only] if args.only else ["listening", "speaking"]
        if not args.replace and (dest / "portrait.jpg").is_file():
            modes = [mode for mode in modes if not (dest / (mode + ".mp4")).is_file()]
            if not modes:
                continue
        source = (args.portraits / (ref + ".jpg") if args.portraits
                  else LIBRARY / ref / "portrait.jpg")
        if not source.is_file():
            raise FileNotFoundError(source)
        target = dest / "portrait.jpg"
        if target.is_file() and len(modes) < 2 and source.read_bytes() != target.read_bytes():
            parser.error("A new portrait requires replacing both clips together.")
        with tempfile.TemporaryDirectory() as work:
            cfg.source = str(source)
            cfg.output_dir = work
            for mode in modes:
                count = 0
                started = time.monotonic()
                cfg.driving = loop_template(mode, Path(work))
                video, _ = pipeline.execute(cfg)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-i", video, "-an",
                                "-c:v", "copy", "-movflags", "+faststart",
                                str(Path(work) / (mode + ".mp4"))], check=True)
                print(ref, mode, round(time.monotonic() - started, 2), "seconds", flush=True)
            dest.mkdir(exist_ok=True, parents=True)
            for mode in modes:
                shutil.copyfile(Path(work) / (mode + ".mp4"), dest / (mode + ".mp4"))
            if source.resolve() != target.resolve():
                shutil.copyfile(source, target)


if __name__ == "__main__":
    main()
