"""Convert the pinned EfficientNet-B1 state dict to the studio's int8 kernels.
Usage: python tools/convert-cabin.py efficientnet_model.pth (numpy and torch).
No model repository code is run. See apps/web/public/cabin/NOTICE.txt.
"""
from pathlib import Path
import hashlib
import struct
import sys
import numpy as np
import torch

source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != "af94d40151325074deb753806aed59b9c4d5c53db35f16ff95a0f8871cbb2080":
    raise ValueError("Check the pinned source checkpoint")
state = torch.load(source, map_location="cpu", weights_only=True)
output = bytearray()


def layer(name, norm=None):
    weights = state[name + ".weight"].numpy().copy()
    if weights.ndim == 2:
        weights = weights[:, :, None, None]
    if norm:
        bn = {k: state[norm + "." + k].numpy()
              for k in ("running_mean", "running_var", "weight", "bias")}
        factor = bn["weight"] / np.sqrt(bn["running_var"] + 1e-5)
        weights *= factor[:, None, None, None]
        bias = bn["bias"] - factor * bn["running_mean"]
    else:
        bias = state[name + ".bias"].numpy()
    # Symmetric per-output-channel quantization, in TF.js HWIO order.
    scale = np.maximum(1e-12, np.max(np.abs(weights), axis=(1, 2, 3)) / 127)
    kernel = np.rint(weights.transpose(2, 3, 1, 0) / scale).astype("i1")
    output.extend(struct.pack("<III", *weights.shape[:3]))
    for a in (bias, scale):
        output.extend(a.astype("<f4").tobytes())
    output.extend(kernel.tobytes())


layer("conv_stem", "bn1")
for stage, count in enumerate([2, 3, 3, 4, 4, 5, 2]):
    for block in range(count):
        prefix = f"blocks.{stage}.{block}."
        if stage:
            layer(prefix + "conv_pw", prefix + "bn1")
        layer(prefix + "conv_dw", prefix + ("bn2" if stage else "bn1"))
        layer(prefix + "se.conv_reduce")
        layer(prefix + "se.conv_expand")
        layer(prefix + ("conv_pwl" if stage else "conv_pw"), prefix + ("bn3" if stage else "bn2"))
layer("conv_head", "bn2")
layer("classifier")
target = Path(__file__).resolve().parents[1] / "apps/web/public/cabin/efficientnet-b1-v1.bin"
target.parent.mkdir(exist_ok=True)
target.write_bytes(output)
print(len(output), hashlib.sha256(output).hexdigest())
